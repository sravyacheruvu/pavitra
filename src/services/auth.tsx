import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Linking, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

const NATIVE_AUTH_REDIRECT_URL = "pavitra://auth/callback";

/**
 * Returns the platform-appropriate Supabase Auth redirect URL.
 * - Web: current origin (or EXPO_PUBLIC_APP_URL fallback)
 * - iOS / Android: custom deep-link scheme `pavitra://auth/callback`
 */
export function getAuthRedirectUrl(): string | undefined {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.location?.origin) {
      return window.location.origin;
    }
    return process.env.EXPO_PUBLIC_APP_URL || undefined;
  }
  return NATIVE_AUTH_REDIRECT_URL;
}

/** Extract query and hash fragment parameters from an auth callback URL. */
function parseAuthParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const qIdx = url.indexOf("?");
  const hIdx = url.indexOf("#");

  const collect = (raw: string) => {
    for (const part of raw.split("&")) {
      if (!part) continue;
      const eq = part.indexOf("=");
      if (eq < 0) continue;
      const k = decodeURIComponent(part.slice(0, eq));
      const v = decodeURIComponent(part.slice(eq + 1).replace(/\+/g, " "));
      params[k] = v;
    }
  };

  if (qIdx >= 0) {
    const end = hIdx > qIdx ? hIdx : url.length;
    collect(url.slice(qIdx + 1, end));
  }
  if (hIdx >= 0) {
    collect(url.slice(hIdx + 1));
  }
  return params;
}

/**
 * Auth state backed by Supabase Auth (email + password). Session is persisted
 * via the supabase client's AsyncStorage storage adapter and refreshed
 * automatically.
 */
type AuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  /** true while the user is following a password-reset link (show "set a new password"). */
  recovery: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  updatePassword: (password: string) => Promise<{ error?: string }>;
  deleteAccount: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({
  session: null,
  user: null,
  loading: true,
  recovery: false,
  signIn: async () => ({}),
  signUp: async () => ({}),
  resetPassword: async () => ({}),
  updatePassword: async () => ({}),
  deleteAccount: async () => ({}),
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // When the user opens a password-reset link, Supabase signs them into a
      // short-lived recovery session and fires PASSWORD_RECOVERY. We route them
      // to the "set a new password" screen instead of into the app.
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });

    // On iOS/Android, handle deep-link redirects from Supabase confirmation &
    // password-reset emails (e.g. `pavitra://auth/callback#access_token=...`
    // or `pavitra://auth/callback?code=...`).
    const handleIncomingUrl = async (url: string | null) => {
      if (!url || Platform.OS === "web") return;
      const params = parseAuthParams(url);
      if (params.type === "recovery") {
        setRecovery(true);
      }
      if (params.code) {
        await supabase.auth.exchangeCodeForSession(params.code);
        return;
      }
      if (params.access_token && params.refresh_token) {
        await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
      }
    };

    let linkSub: { remove: () => void } | undefined;
    if (Platform.OS !== "web") {
      Linking.getInitialURL().then(handleIncomingUrl).catch(() => {});
      linkSub = Linking.addEventListener("url", ({ url }) => {
        handleIncomingUrl(url).catch(() => {});
      });
    }

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
      linkSub?.remove();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return { error: error?.message };
  };

  const signUp = async (email: string, password: string) => {
    const emailRedirectTo = getAuthRedirectUrl();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    });
    if (error) return { error: error.message };
    // Supabase returns HTTP 200 with an empty `identities` array (and sends no
    // email) when signing up with an already-confirmed email address.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        error: "An account with this email already exists. Please log in or tap Forgot password.",
      };
    }
    // If email confirmation is enabled, there is no session until confirmed.
    return { needsConfirmation: !data.session };
  };

  const resetPassword = async (email: string) => {
    const redirectTo = getAuthRedirectUrl();
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      redirectTo ? { redirectTo } : undefined
    );
    return { error: error?.message };
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: error.message };
    setRecovery(false);
    return {};
  };

  const deleteAccount = async () => {
    const { data, error } = await supabase.functions.invoke("delete-account", {
      method: "POST",
    });
    if (error) {
      return { error: error.message || "Could not delete account." };
    }
    if (data && typeof data === "object" && "error" in data && data.error) {
      return { error: String(data.error) };
    }
    await Promise.all(
      ["pavitra.profile", "pavitra.family.v1", "pavitra.location"].map((k) =>
        AsyncStorage.removeItem(k)
      )
    ).catch(() => {});
    setRecovery(false);
    await supabase.auth.signOut().catch(() => {});
    return {};
  };

  const signOut = async () => {
    setRecovery(false);
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        recovery,
        signIn,
        signUp,
        resetPassword,
        updatePassword,
        deleteAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
