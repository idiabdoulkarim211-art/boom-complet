import { useEffect, useState } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import { initAds } from "../src/services/admob";
import { initNotifications } from "../lib/permissions";

// Empêche la fermeture auto de l'écran natif
try {
  SplashScreen.preventAutoHideAsync();
} catch (_) {}

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        await initAds();
try{await initNotifications();}catch(_){}
      } catch (_) {}
      setReady(true);
      try {
        await SplashScreen.hideAsync();
      } catch (_) {}
    })();
  }, []);

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: "#0a0a0a" }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#0a0a0a" }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack
          initialRouteName="splash"
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#0a0a0a" },
            animation: "fade",
          }}
        />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export { default as ErrorBoundary } from "../src/components/ErrorBoundary";
