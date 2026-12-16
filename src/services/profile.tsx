import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";
import { useAuth } from "./auth";
import { useLang } from "../i18n";

/**
 * User profile captured during onboarding and editable later. Persisted to
 * AsyncStorage for instant offline startup and synced to Supabase
 * `public.user_profiles` whenever the user is signed in.
 */

export type Sampradaya = "smarta" | "vaishnava" | "shaiva" | "other";
export type MonthSystem = "amanta" | "purnimanta";

export type NotifPrefs = {
  enabled: boolean;
  dailySankalpam: boolean;
  festivals: boolean;
  rahuKalam: boolean;
  familyTithi: boolean;
};

export const DEFAULT_NOTIFS: NotifPrefs = {
  enabled: false,
  dailySankalpam: true,
  festivals: true,
  rahuKalam: false,
  familyTithi: true,
};

export type Profile = {
  name?: string;
  gotra?: string;
  ishtaDevata?: string; // deity id
  dob?: string; // ISO YYYY-MM-DD
  tob?: string; // birth time, HH:MM (24h) — sharpens the nakshatra
  birthPlace?: string; // display label, e.g. "Hyderabad, India"
  birthTimeZone?: string; // IANA tz of the birth place, for an accurate instant
  birthLat?: number;
  birthLng?: number;
  nakshatra?: string; // derived birth nakshatra
  tradition?: { monthSystem: MonthSystem; sampradaya: Sampradaya };
  deities?: string[]; // followed deity ids
  notifications?: NotifPrefs;
  completedAt?: string;
};

const STORAGE_KEY = "pavitra.profile";

type Ctx = {
  profile: Profile;
  ready: boolean;
  update: (patch: Partial<Profile>) => void;
  reset: () => void;
};

const ProfileContext = createContext<Ctx>({
  profile: {},
  ready: true,
  update: () => {},
  reset: () => {},
});

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { lang } = useLang();
  const [profile, setProfile] = useState<Profile>({});
  const [ready, setReady] = useState(false);
  const localRef = useRef<Profile>({});

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as Profile;
          localRef.current = parsed;
          setProfile(parsed);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // Cloud sync when signed in: hydrate from Supabase, or seed cloud if empty.
  useEffect(() => {
    if (!user?.id || !ready) return;
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("user_profiles")
          .select("profile")
          .eq("user_id", user.id)
          .maybeSingle();
        if (cancelled || error) return;
        const cloud = (data?.profile ?? null) as Profile | null;
        if (cloud && Object.keys(cloud).length > 0) {
          const merged = { ...localRef.current, ...cloud };
          localRef.current = merged;
          setProfile(merged);
          AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged)).catch(() => {});
        } else if (Object.keys(localRef.current).length > 0) {
          await supabase.from("user_profiles").upsert(
            {
              user_id: user.id,
              profile: localRef.current,
              lang,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );
        }
      } catch {
        // Offline / network errors stay silent; local cache remains authoritative.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, ready]);

  const persist = (p: Profile) => {
    localRef.current = p;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(p)).catch(() => {});
    if (user?.id) {
      supabase
        .from("user_profiles")
        .upsert(
          {
            user_id: user.id,
            profile: p,
            lang,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        )
        .then(() => {}, () => {});
    }
  };

  const update = (patch: Partial<Profile>) =>
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      persist(next);
      return next;
    });

  const reset = () => {
    localRef.current = {};
    setProfile({});
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    if (user?.id) {
      supabase.from("user_profiles").delete().eq("user_id", user.id).then(() => {}, () => {});
    }
  };

  return (
    <ProfileContext.Provider value={{ profile, ready, update, reset }}>
      {children}
    </ProfileContext.Provider>
  );
}

export const useProfile = () => useContext(ProfileContext);
