import React, { useEffect, useState, useCallback, useRef } from "react";
import { View, Text, StyleSheet, AppState } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ADMOB, loadAdMobModules, bannerUnitId } from "../services/admob";

const BANNER_H = 50;
// Google official test banner — only used in __DEV__
const TEST_BANNER = "ca-app-pub-3940256099942544/6300978111";

export default function AdBanner() {
  const insets = useSafeAreaInsets();
  const [Banner, setBanner] = useState(null);
  const [size, setSize] = useState(null);
  const [fail, setFail] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const retryRef = useRef(null);
  const mounted = useRef(true);

  const unitId = bannerUnitId();

  const tryLoad = useCallback(() => {
    if (!unitId && !ADMOB.banner) {
      setFail(true);
      return;
    }
    try {
      if (!loadAdMobModules()) {
        if (__DEV__) console.log("[AdBanner] SDK AdMob non dispo (Expo Go ?)");
        setFail(true);
        return;
      }
      const ads = require("react-native-google-mobile-ads");
      setBanner(() => ads.BannerAd);
      setSize(
        ads.BannerAdSize?.ANCHORED_ADAPTIVE_BANNER ||
          ads.BannerAdSize?.BANNER ||
          ads.TestIds?.BANNER
      );
      setFail(false);
    } catch (e) {
      if (__DEV__) console.log("[AdBanner] load error:", e?.message || e);
      setFail(true);
    }
  }, [unitId]);

  // Initial load
  useEffect(() => {
    mounted.current = true;
    tryLoad();
    return () => {
      mounted.current = false;
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, [tryLoad]);

  // On app foreground: always reset fail and remount banner
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active" && mounted.current) {
        setFail(false);
        setReloadKey((k) => k + 1);
        tryLoad();
      }
    });
    return () => sub?.remove?.();
  }, [tryLoad]);

  // Delayed retry after failure
  useEffect(() => {
    if (!fail) return;
    if (retryRef.current) clearTimeout(retryRef.current);
    retryRef.current = setTimeout(() => {
      if (!mounted.current) return;
      setFail(false);
      setReloadKey((k) => k + 1);
      tryLoad();
    }, 8000);
    return () => {
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, [fail, tryLoad]);

  const wrapStyle = [
    styles.wrap,
    { minHeight: BANNER_H, paddingBottom: Math.max(insets.bottom, 0) },
  ];

  if ((!unitId && !ADMOB.banner) || fail || !Banner || !size) {
    return (
      <View style={[styles.fb, wrapStyle]}>
        <Text style={styles.fbt}>Publicité BOOM</Text>
      </View>
    );
  }

  try {
    return (
      <View style={wrapStyle} key={reloadKey}>
        <Banner
          unitId={unitId || ADMOB.banner}
          size={size}
          requestOptions={{ requestNonPersonalizedAdsOnly: true }}
          onAdFailedToLoad={(err) => {
            if (__DEV__) console.log("[AdBanner] ad failed:", err?.message || err);
            setFail(true);
          }}
        />
      </View>
    );
  } catch (e) {
    if (__DEV__) console.log("[AdBanner] render error:", e?.message || e);
    return (
      <View style={[styles.fb, wrapStyle]}>
        <Text style={styles.fbt}>Publicité BOOM</Text>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: "#2a2a2a",
    backgroundColor: "#0a0a0a",
  },
  fb: { backgroundColor: "#141414" },
  fbt: { color: "#666", fontSize: 11 },
});
