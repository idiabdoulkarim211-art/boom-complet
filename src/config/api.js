/**
 * BOOM API config — les 11 clés viennent uniquement de process.env.
 * Jamais de clé en dur. Clé vide = fonctionnalité en secours, pas de crash.
 */
const mask = (v) => {
  if (!v) return "";
  if (v.length <= 8) return "••••";
  return v.slice(0, 4) + "••••" + v.slice(-4);
};

export const API = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || "",
  supabaseAnon: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "",
  admobApp: process.env.EXPO_PUBLIC_ADMOB_APP_ID || "",
  admobBanner: process.env.EXPO_PUBLIC_ADMOB_BANNER || "",
  admobRewarded: process.env.EXPO_PUBLIC_ADMOB_REWARDED || "",
  admobInterstitial: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL || "",
  guardian: process.env.EXPO_PUBLIC_GUARDIAN_API_KEY || "",
  football: process.env.EXPO_PUBLIC_FOOTBALL_API_KEY || "",
  gemini: process.env.EXPO_PUBLIC_GEMINI_API_KEY || "",
  appId: process.env.EXPO_PUBLIC_APP_ID || "",
  extraSecret: process.env.EXPO_PUBLIC_EXTRA_SECRET || "",
};

/** En-têtes optionnels app (APP_ID + EXTRA_SECRET) pour requêtes BOOM */
export function boomHeaders(extra = {}) {
  const h = { ...extra };
  if (API.appId) h["X-Boom-App-Id"] = API.appId;
  if (API.extraSecret) h["X-Boom-Client"] = API.extraSecret.slice(0, 32);
  return h;
}

export function getApiStatus() {
  const supabaseOk = !!(API.supabaseUrl && API.supabaseAnon);
  const admobOk = !!(API.admobApp && API.admobBanner);

  let admobHint = "manquant";
  if (API.admobApp && API.admobBanner) admobHint = mask(API.admobApp);
  else if (!API.admobApp) admobHint = "App ID manquant";
  else if (!API.admobBanner) admobHint = "Banner manquant";

  return [
    {
      id: "guardian",
      name: "Guardian (Actus)",
      ok: !!API.guardian,
      hint: mask(API.guardian) || "manquant",
    },
    {
      id: "football",
      name: "Football API",
      ok: !!API.football,
      hint: mask(API.football) || "manquant",
    },
    {
      id: "gemini",
      name: "Gemini (Traduction + IA)",
      ok: !!API.gemini,
      hint: mask(API.gemini) || "manquant",
    },
    {
      id: "supabase",
      name: "Supabase",
      ok: supabaseOk,
      hint: supabaseOk ? mask(API.supabaseUrl) : "manquant",
    },
    {
      id: "gdelt",
      name: "GDELT (secours actus)",
      ok: true,
      hint: "sans clé",
    },
    {
      id: "admob",
      name: "AdMob Pubs",
      ok: admobOk,
      hint: admobHint,
    },
  ];
}
