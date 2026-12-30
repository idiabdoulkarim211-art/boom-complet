import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API } from "../config/api";

const SUPABASE_URL = API.supabaseUrl || process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = API.supabaseAnon || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";

if ((!SUPABASE_URL || !SUPABASE_ANON_KEY) && typeof __DEV__ !== "undefined" && __DEV__) {
  console.warn("Supabase pas branché — EXPO_PUBLIC_SUPABASE_URL / ANON_KEY manquants");
}

export const supabase = createClient(
  SUPABASE_URL || "https://placeholder.supabase.co",
  SUPABASE_ANON_KEY || "placeholder",
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

export function isSupabaseConfigured() {
  return !!(SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_URL.includes("placeholder"));
}
