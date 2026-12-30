import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState, useMemo } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { COUNTRY_CODES } from "../src/data/countries";
import { signInEmail, signUpEmail, signInPhone, signUpPhone, getSession   signInOAuth,
  finishOAuthLogin,
} from "../src/services/auth";

async function goHome() {
  try {
    await AsyncStorage.setItem("boom-logged", "true");
  } catch (_) {}
  // petit délai pour laisser AsyncStorage finir (évite écran blanc)
  setTimeout(() => {
    try {
      router.replace("/(tabs)");
    } catch (_) {
      try { router.push("/(tabs)/"); } catch (_) {}
    }
  }, 80);
}

export default function Index() {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState("login");
  const [authType, setAuthType] = useState("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [country, setCountry] = useState(COUNTRY_CODES.find((c) => c.code === "+227" || c.name === "Niger") || COUNTRY_CODES[0]);
  const [showCodes, setShowCodes] = useState(false);
  const [searchCode, setSearchCode] = useState("");

  const filtered = useMemo(() => {
    const q = searchCode.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter((c) => c.code.includes(q) || c.name.toLowerCase().includes(q));
  }, [searchCode]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await getSession();
        if (session && !cancelled) {
          await AsyncStorage.setItem("boom-logged", "true");
          setTimeout(() => {
            try { router.replace("/(tabs)"); } catch (_) {}
          }, 50);
          return;
        }
        // Session absente : nettoyer flag local, rester sur login
        try { await AsyncStorage.removeItem("boom-logged"); } catch (_) {}
      } catch (_) {}
      if (!cancelled) setReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  const fullPhone = () => country.code + phone.replace(/\D/g, "");

    const saveLocalUser = async (u) => {
    try {
      // Sécurité : jamais de mot de passe en clair
      const safe = {
        id: u.id,
        email: u.email || "",
        phone: u.phone || "",
        username: u.username || "",
        fullName: u.fullName || "",
        provider: u.provider || "",
      };
      await AsyncStorage.setItem("boom-user", JSON.stringify(safe));
      const raw = await AsyncStorage.getItem("boom-users");
      const users = raw ? JSON.parse(raw) : [];
      const i = users.findIndex((x) => x.id === safe.id || (safe.email && x.email === safe.email) || (safe.phone && x.phone === safe.phone));
      if (i >= 0) users[i] = { ...users[i], ...safe, password: undefined };
      else users.push(safe);
      // strip passwords from stored list
      const cleaned = users.map(({ password, ...rest }) => rest);
      await AsyncStorage.setItem("boom-users", JSON.stringify(cleaned));
    } catch (_) {}
  };

  const onLogin = async () => {
    setError("");
    if (authType === "phone" && (!phone.trim() || !password)) {
      setError("Remplis le numéro et le mot de passe");
      return;
    }
    if (authType === "email" && (!email.trim() || !password)) {
      setError("Remplis l'email et le mot de passe");
      return;
    }
    setLoading(true);
    try {
      if (authType === "email") await signInEmail({ email: email.trim().toLowerCase(), password });
      else await signInPhone({ fullPhone: fullPhone(), password });
      await goHome();
    } catch (e) {
      setError(e?.message || "Identifiants incorrects. Inscris-toi d'abord.");
    } finally {
      setLoading(false);
    }
  };

  const onRegister = async () => {
    setError("");
    if (!fullName.trim() || !username.trim() || !password) {
      setError("Remplis tous les champs");
      return;
    }
    if (password.length < 6) {
      setError("Mot de passe min. 6 caractères");
      return;
    }
    if (authType === "phone" && phone.replace(/\D/g, "").length < 8) {
      setError("Numéro invalide");
      return;
    }
    if (authType === "email" && !email.includes("@")) {
      setError("Email invalide");
      return;
    }
    setLoading(true);
    try {
      if (authType === "email") {
        await signUpEmail({
          email: email.trim().toLowerCase(),
          password,
          fullName: fullName.trim(),
          username: username.trim(),
        });
      } else {
        await signUpPhone({
          fullPhone: fullPhone(),
          password,
          fullName: fullName.trim(),
          username: username.trim(),
        });
      }
      await goHome();
    } catch (e) {
      try {
        const mail = authType === "email" ? email.trim().toLowerCase() : fullPhone().replace(/\+/g, "") + "@boom.app";
        const u = {
          id: "local_" + Date.now(),
          email: mail,
          phone: authType === "phone" ? fullPhone() : "",
          username: username.trim(),
          fullName: fullName.trim(),
        };
        await saveLocalUser(u);
        await goHome();
      } catch (e) {
        setError(e?.message || "Inscription impossible");
      }
    } finally {
      setLoading(false);
    }
  };

  /** Social OAuth : pas de faux comptes. Affiche Bientôt tant que non branché. */
    const socialLogin = async (provider) => {
    try {
      setError("");
      const url = await signInOAuth(provider);
      const result = await WebBrowser.openAuthSessionAsync(url, "boom://auth/callback");
      if (result.type !== "success" || !result.url) {
        setError("Connexion annulée.");
        return;
      }
      const data = await finishOAuthLogin(result.url);
      saveLocalUser(data.user);
      goHome();
    } catch (e) {
      setError(e?.message || "Connexion impossible");
    }
  };

  if (!ready) {
    return (
      <View style={styles.center}>
        <Image source={require("../assets/logo.png")} style={{ width: 48, height: 48 }} contentFit="contain" />
        <ActivityIndicator color="#ff6a00" size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.box} keyboardShouldPersistTaps="handled">
          <Image source={require("../assets/logo.png")} style={{ width: 48, height: 48 }} contentFit="contain" />
          <Text style={styles.sub}>{mode === "login" ? "Connecte-toi" : "Crée ton compte"}</Text>

          <View style={styles.authTabs}>
            <TouchableOpacity style={[styles.authTab, authType === "phone" && styles.authTabOn]} onPress={() => setAuthType("phone")}>
              <Text style={styles.authTabT}>Téléphone</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.authTab, authType === "email" && styles.authTabOn]} onPress={() => setAuthType("email")}>
              <Text style={styles.authTabT}>Email</Text>
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          {authType === "phone" ? (
            <>
              <View style={styles.phoneRow}>
                <TouchableOpacity style={styles.codeBtn} onPress={() => setShowCodes(!showCodes)}>
                  <Text style={styles.codeText}>{country.flag} {country.code} ▾</Text>
                </TouchableOpacity>
                <TextInput style={styles.phoneInput} placeholder="Numero" placeholderTextColor="#a3a3a3" keyboardType="phone-pad" value={phone} onChangeText={(t) => { setPhone(t); setError(""); }} />
              </View>
              {showCodes && (
                <View style={styles.codeList}>
                  <TextInput style={styles.search} placeholder="Rechercher pays..." placeholderTextColor="#a3a3a3" value={searchCode} onChangeText={setSearchCode} />
                  <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                    {filtered.map((c) => (
                      <TouchableOpacity key={c.code + c.name} style={styles.codeItem} onPress={() => { setCountry(c); setShowCodes(false); setSearchCode(""); }}>
                        <Text style={{ color: "#fff" }}>{c.flag}  {c.code}  {c.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </>
          ) : (
            <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#a3a3a3" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={(t) => { setEmail(t); setError(""); }} />
          )}

          {mode === "register" && (
            <>
              <TextInput style={styles.input} placeholder="Nom complet" placeholderTextColor="#a3a3a3" value={fullName} onChangeText={(t) => { setFullName(t); setError(""); }} />
              <TextInput style={styles.input} placeholder="Nom d'utilisateur" placeholderTextColor="#a3a3a3" autoCapitalize="none" value={username} onChangeText={(t) => { setUsername(t); setError(""); }} />
            </>
          )}

          <TextInput style={styles.input} placeholder="Mot de passe" placeholderTextColor="#a3a3a3" secureTextEntry value={password} onChangeText={(t) => { setPassword(t); setError(""); }} />

          <TouchableOpacity style={styles.btn} onPress={mode === "login" ? onLogin : onRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnT}>{mode === "login" ? "Se connecter" : "S'inscrire"}</Text>}
          </TouchableOpacity>

          <View style={{ marginTop: 16, gap: 8 }}>
            <TouchableOpacity style={styles.social} onPress={() => socialLogin("google")} disabled={loading}>
              <Text style={styles.socialT}>Continuer avec Google</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.social} onPress={() => socialLogin("facebook")} disabled={loading}>
              <Text style={styles.socialT}>Continuer avec Facebook</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.social} onPress={() => socialLogin("apple")} disabled={loading}>
              <Text style={styles.socialT}>Continuer avec Apple</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} style={{ marginTop: 18 }}>
            <Text style={styles.link}>
              {mode === "login" ? <>Pas de compte ? <Text style={styles.orange}>Inscris-toi</Text></> : <>Déjà un compte ? <Text style={styles.orange}>Connecte-toi</Text></>}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0a0a0a" },
  center: { flex: 1, backgroundColor: "#0a0a0a", justifyContent: "center", alignItems: "center" },
  box: { flexGrow: 1, justifyContent: "center", padding: 28 },
  logo: { fontSize: 40, fontWeight: "900", color: "#ff6a00", textAlign: "center", marginBottom: 6 },
  sub: { color: "#a3a3a3", textAlign: "center", marginBottom: 16 },
  authTabs: { flexDirection: "row", marginBottom: 14, gap: 8 },
  authTab: { flex: 1, padding: 10, borderRadius: 10, backgroundColor: "#141414", alignItems: "center" },
  authTabOn: { backgroundColor: "#ff6a00" },
  authTabT: { color: "#fff", fontWeight: "700" },
  error: { color: "#ff3b30", textAlign: "center", marginBottom: 10, fontWeight: "600" },
  phoneRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  codeBtn: { backgroundColor: "#141414", borderWidth: 1, borderColor: "#2a2a2a", borderRadius: 10, paddingHorizontal: 12, justifyContent: "center" },
  codeText: { color: "#fff", fontWeight: "600" },
  phoneInput: { flex: 1, backgroundColor: "#141414", borderWidth: 1, borderColor: "#2a2a2a", borderRadius: 10, padding: 14, color: "#fff" },
  codeList: { backgroundColor: "#141414", borderRadius: 10, borderWidth: 1, borderColor: "#2a2a2a", marginBottom: 12 },
  search: { padding: 12, color: "#fff", borderBottomWidth: 1, borderBottomColor: "#2a2a2a" },
  codeItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: "#2a2a2a" },
  input: { backgroundColor: "#141414", borderWidth: 1, borderColor: "#2a2a2a", borderRadius: 10, padding: 14, color: "#fff", marginBottom: 12 },
  btn: { backgroundColor: "#ff6a00", borderRadius: 10, padding: 14, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "700", fontSize: 16 },
  social: { backgroundColor: "#141414", borderRadius: 10, padding: 12, borderWidth: 1, borderColor: "#2a2a2a", alignItems: "center" },
  socialT: { color: "#fff", fontWeight: "600" },
  link: { color: "#a3a3a3", textAlign: "center" },
  orange: { color: "#ff6a00", fontWeight: "700" },
});
