import { useState } from "react";
import { Platform, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, DefaultTheme, Theme } from "@react-navigation/native";

import BottomTabNavigator from "./BottomTabNavigator";
import OnboardingScreen from "../screens/OnboardingScreen";
import AuthScreen from "../screens/AuthScreen";
import WebLandingScreen from "../screens/WebLandingScreen";
import { veranda } from "../theme/colors";
import { useLang } from "../i18n";
import { useAuth } from "../services/auth";

const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: veranda.parchment,
    primary: veranda.marigold,
    card: veranda.parchment,
    border: `${veranda.brass}66`,
    text: veranda.teak,
  },
};

/**
 * Root navigation.
 * - On web: unauthenticated visitors see the full Pavitra landing page
 *   (`WebLandingScreen`), then move into Sign In / Create Account and the app.
 *   Password-reset links (`recovery`) and signed-in users bypass the landing page.
 * - On native (iOS/Android): onboarding language wizard → auth → bottom tabs.
 */
export default function RootNavigator() {
  const { ready, onboarded } = useLang();
  const { session, loading: authLoading, recovery } = useAuth();
  const [webAuthMode, setWebAuthMode] = useState<"login" | "signup" | null>(null);

  // Avoid a flash of the wrong screen while AsyncStorage / session load.
  if (!ready || authLoading)
    return <View style={{ flex: 1, backgroundColor: veranda.parchment }} />;

  // Supabase is active, so the AuthScreen gate is enabled. To bypass auth
  // (e.g. an open demo build), set AUTH_ENABLED = false.
  const AUTH_ENABLED = true;

  // Web visitors who aren't signed in (and aren't following a password-reset link)
  // land on the full Pavitra showcase page first.
  if (Platform.OS === "web" && AUTH_ENABLED && !session && !recovery) {
    if (webAuthMode) {
      return (
        <>
          <StatusBar style="dark" />
          <AuthScreen
            initialMode={webAuthMode}
            onBack={() => setWebAuthMode(null)}
          />
        </>
      );
    }
    return (
      <>
        <StatusBar style="light" />
        <WebLandingScreen onOpenAuth={(mode) => setWebAuthMode(mode)} />
      </>
    );
  }

  // A password-reset link lands here: show the "set a new password" screen even
  // though Supabase has created a temporary recovery session.
  if (AUTH_ENABLED && (recovery || !session)) {
    if (!onboarded && Platform.OS !== "web") {
      return (
        <>
          <StatusBar style="dark" />
          <OnboardingScreen />
        </>
      );
    }
    return (
      <>
        <StatusBar style="dark" />
        <AuthScreen />
      </>
    );
  }

  if (!onboarded) {
    return (
      <>
        <StatusBar style="dark" />
        <OnboardingScreen />
      </>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style="dark" />
      <BottomTabNavigator />
    </NavigationContainer>
  );
}
