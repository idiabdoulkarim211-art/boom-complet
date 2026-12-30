import { API } from "../config/api";

// Uniquement depuis .env — jamais d'ID en dur
export const ADMOB = {
  appId: API.admobApp || process.env.EXPO_PUBLIC_ADMOB_APP_ID || "",
  banner: API.admobBanner || process.env.EXPO_PUBLIC_ADMOB_BANNER || "",
  rewarded: API.admobRewarded || process.env.EXPO_PUBLIC_ADMOB_REWARDED || "",
  interstitial: API.admobInterstitial || process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL || "",
};

const TEST_BANNER = "ca-app-pub-3940256099942544/6300978111";
const TEST_REWARDED = "ca-app-pub-3940256099942544/5224354917";
const TEST_INTERSTITIAL = "ca-app-pub-3940256099942544/1033173712";

export function bannerUnitId() {
  if (typeof __DEV__ !== "undefined" && __DEV__) return TEST_BANNER;
  return ADMOB.banner || TEST_BANNER;
}

export function rewardedUnitId() {
  if (typeof __DEV__ !== "undefined" && __DEV__) return TEST_REWARDED;
  return ADMOB.rewarded || "";
}

export function interstitialUnitId() {
  if (typeof __DEV__ !== "undefined" && __DEV__) return TEST_INTERSTITIAL;
  return ADMOB.interstitial || "";
}

let adsReady = false;

export async function initAds() {
  try {
    const mobileAds = require("react-native-google-mobile-ads").default;
    await mobileAds().initialize();
    adsReady = true;
  } catch (_) {
    adsReady = false;
  }
  return adsReady;
}

export function showRewarded() {
  return new Promise((resolve) => {
    const unit = rewardedUnitId();
    if (!unit) {
      resolve(false);
      return;
    }
    try {
      const { RewardedAd, RewardedAdEventType } = require("react-native-google-mobile-ads");
      const rewarded = RewardedAd.createForAdRequest(unit, {
        requestNonPersonalizedAdsOnly: true,
      });
      const unsubLoad = rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
        try {
          rewarded.show();
        } catch (_) {
          resolve(false);
        }
      });
      const unsubEarn = rewarded.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => resolve(true));
      rewarded.addAdEventListener(RewardedAdEventType.ERROR || "error", () => resolve(false));
      rewarded.load();
      setTimeout(() => {
        try {
          unsubLoad();
          unsubEarn();
        } catch (_) {}
        resolve(false);
      }, 15000);
    } catch (_) {
      resolve(false);
    }
  });
}

export function showInterstitial() {
  return new Promise((resolve) => {
    const unit = interstitialUnitId();
    if (!unit) {
      resolve(false);
      return;
    }
    try {
      const { InterstitialAd, AdEventType } = require("react-native-google-mobile-ads");
      const interstitial = InterstitialAd.createForAdRequest(unit, {
        requestNonPersonalizedAdsOnly: true,
      });
      const unsub = interstitial.addAdEventListener(AdEventType.LOADED, () => {
        try {
          interstitial.show();
          resolve(true);
        } catch (_) {
          resolve(false);
        }
      });
      interstitial.addAdEventListener(AdEventType.ERROR, () => resolve(false));
      interstitial.load();
      setTimeout(() => {
        try {
          unsub();
        } catch (_) {}
        resolve(false);
      }, 12000);
    } catch (_) {
      resolve(false);
    }
  });
}


/** Compat AdBanner : tente de charger le module natif */
export function loadAdMobModules() {
  try {
    require("react-native-google-mobile-ads");
    return true;
  } catch (_) {
    return false;
  }
}
