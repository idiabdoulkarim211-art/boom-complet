import React, { useEffect, useRef } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { getSession } from "../src/services/auth";

export default function Splash() {
  const cancelled = useRef(false);

  useEffect(() => {
    cancelled.current = false;
    const maxTimer = setTimeout(() => {
      // sécurité : ne pas bloquer plus de 2s
      if (!cancelled.current) navigateNext(false);
    }, 2000);

    (async () => {
      try {
        await SplashScreen.hideAsync();
      } catch (_) {}

      let hasSession = false;
      try {
        const session = await getSession();
        hasSession = !!session;
      } catch (_) {
        hasSession = false;
      }

      // Ne pas se fier uniquement à boom-logged
      if (!hasSession) {
        try {
          await AsyncStorage.removeItem("boom-logged");
        } catch (_) {}
      } else {
        try {
          await AsyncStorage.setItem("boom-logged", "true");
        } catch (_) {}
      }

      if (!cancelled.current) {
        clearTimeout(maxTimer);
        navigateNext(hasSession);
      }
    })();

    return () => {
      cancelled.current = true;
      clearTimeout(maxTimer);
    };
  }, []);

  function navigateNext(hasSession) {
    try {
      if (cancelled.current) return;
      if (hasSession) {
        router.replace("/(tabs)/index");
      } else {
        // route login = index
        router.replace("/");
      }
    } catch (_) {}
  }

  return (
    <View style={styles.root}>
      <Image source={require("../assets/logo.png")} style={styles.logo} contentFit="contain" />
      <ActivityIndicator color="#ff6a00" style={{ marginTop: 28 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a", alignItems: "center", justifyContent: "center" },
  logo: { width: 160, height: 160 },
});
