import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../lib/supabase";

function cleanEmail(email) {
  return String(email || "").trim().toLowerCase();
}
function cleanUsername(u) {
  return String(u || "").trim().toLowerCase().replace(/\s+/g, "");
}
function cleanPhone(fullPhone) {
  return String(fullPhone || "").replace(/[^\d]/g, "");
}

export async function signUpEmail({ email, password, fullName, username }) {
  const em = cleanEmail(email);
  const un = cleanUsername(username);
  if (!em.includes("@")) throw new Error("Email invalide");
  if (!password || password.length < 6) throw new Error("Mot de passe min. 6 caractères");
  if (!un) throw new Error("Pseudo requis");

  const { data, error } = await supabase.auth.signUp({
    email: em,
    password,
    options: { data: { full_name: fullName || "", username: un } },
  });
  if (error) throw new Error(error.message || "Inscription impossible");

  const uid = data.user?.id;
  if (uid) {
    const { error: pErr } = await supabase.from("profiles").upsert({
      id: uid,
      username: un,
      full_name: fullName || "",
      avatar_url: null,
    });
    if (pErr && __DEV__) console.log("[auth] profile upsert", pErr.message);
    if (pErr?.message?.includes("unique") || pErr?.code === "23505") {
      throw new Error("Ce pseudo est déjà pris");
    }
  }

  if (data.session) {
    await AsyncStorage.setItem("boom-logged", "true");
    return data;
  }
  // email confirmation required
  throw new Error("Vérifie ton email pour confirmer le compte");
}

export async function signInEmail({ email, password }) {
  const em = cleanEmail(email);
  if (!em || !password) throw new Error("Email et mot de passe requis");
  const { data, error } = await supabase.auth.signInWithPassword({ email: em, password });
  if (error) throw new Error(error.message || "Identifiants incorrects");
  if (data.session) await AsyncStorage.setItem("boom-logged", "true");
  return data;
}

export async function signUpPhone({ fullPhone, password, fullName, username }) {
  const digits = cleanPhone(fullPhone);
  if (digits.length < 8) throw new Error("Numéro invalide");
  const fakeEmail = digits + "@boom.app";
  return signUpEmail({ email: fakeEmail, password, fullName, username });
}

export async function signInPhone({ fullPhone, password }) {
  const digits = cleanPhone(fullPhone);
  if (digits.length < 8) throw new Error("Numéro invalide");
  return signInEmail({ email: digits + "@boom.app", password });
}

export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error && __DEV__) console.log("[auth] signOut", error.message);
  } catch (e) {
    if (__DEV__) console.log("[auth] signOut", e?.message);
  }
  try {
    await AsyncStorage.multiRemove(["boom-logged", "boom-user"]);
  } catch (_) {}
}

export async function getSession() {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      if (__DEV__) console.log("[auth] getSession", error.message);
      return null;
    }
    return data?.session || null;
  } catch (e) {
    if (__DEV__) console.log("[auth] getSession", e?.message);
    return null;
  }
}

export async function toggleLike(postId) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;
    const { data: existing } = await supabase
      .from("likes")
      .select("id")
      .eq("post_id", postId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (existing) {
      const { error } = await supabase.from("likes").delete().eq("id", existing.id);
      return error ? false : false; // unliked
    }
    const { error } = await supabase.from("likes").insert({ post_id: postId, user_id: user.id });
    return !error;
  } catch (e) {
    if (__DEV__) console.log("[auth] toggleLike", e?.message);
    return false;
  }
}

export async function toggleFollow(followingId) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.id === followingId) return false;
    const { data: existing } = await supabase
      .from("follows")
      .select("id")
      .eq("follower_id", user.id)
      .eq("following_id", followingId)
      .maybeSingle();
    if (existing) {
      const { error } = await supabase.from("follows").delete().eq("id", existing.id);
      return error ? false : false;
    }
    const { error } = await supabase.from("follows").insert({
      follower_id: user.id,
      following_id: followingId,
    });
    return !error;
  } catch (e) {
    if (__DEV__) console.log("[auth] toggleFollow", e?.message);
    return false;
  }
}

export async function signInOAuth(provider) {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: "boom://auth/callback", skipBrowserRedirect: true },
  });
  if (error) throw new Error(error.message || "Connexion impossible");
  if (!data?.url) throw new Error("Connexion impossible");
  return data.url;
}

function oauthParam(url, name) {
  const m = url.match(new RegExp("[?&#]" + name + "=([^&#]+)"));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function finishOAuthLogin(url) {
  const code = oauthParam(url, "code");
  let data;
  if (code) {
    const r = await supabase.auth.exchangeCodeForSession(code);
    if (r.error) throw new Error(r.error.message || "Connexion impossible");
    data = r.data;
  } else {
    const at = oauthParam(url, "access_token");
    const rt = oauthParam(url, "refresh_token");
    if (!at || !rt) throw new Error("Connexion annulée");
    const r = await supabase.auth.setSession(at, rt);
    if (r.error) throw new Error(r.error.message || "Connexion impossible");
    data = r.data;
  }
  const user = data?.user;
  if (user) {
    const meta = user.user_metadata || {};
    const base = (user.email || "user").split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").toLowerCase() || "user";
    const un = base + Math.floor(1000 + Math.random() * 9000);
    await supabase.from("profiles").upsert({
      id: user.id,
      username: un,
      full_name: meta.full_name || meta.name || "",
      avatar_url: meta.avatar_url || meta.picture || null,
    }, { onConflict: "id", ignoreDuplicates: true });
  }
  if (data?.session) await AsyncStorage.setItem("boom-logged", "true");
  return data;
}
