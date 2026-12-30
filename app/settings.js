import React, { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { getApiStatus } from "../src/config/api";
import { signOut } from "../src/services/auth";
import { supabase } from "../src/lib/supabase";

const ITEMS = [
  { t: "Notifications", s: "Likes, commentaires, goals", go: "/notifications" },
  { t: "Langue", s: "Hausa, Français, English...", go: "/system/language" },
  { t: "Hors ligne / faible connexion", s: "Téléchargements", go: "/system/offline" },
  { t: "Thème", s: "Noir & orange Boom", go: "soon" },
  { t: "Compte privé", s: "Qui peut te suivre", go: "soon" },
  { t: "Bloquer / Signaler", s: "Sécurité", go: "soon" },
  { t: "Recherche", s: "Personnes, vidéos, sons", go: "/search" },
  { t: "Tendances", s: "Vidéos & hashtags", go: "/search/trending" },
  { t: "AI Boom", s: "Vocal, traduction, légende", go: "/(tabs)/ai" },
  { t: "Vider le cache", s: "App plus rapide", go: "cache" },
  { t: "Aide & Support", s: "Envoyer un problème", go: "/legal/help" },
  { t: "Conditions d'utilisation", s: "Play Store / App Store", go: "/legal/terms" },
  { t: "Confidentialité", s: "Politique", go: "/legal/privacy" },
  { t: "Admin", s: "Propriétaire", go: "/admin", adminOnly: true },
  { t: "Supprimer mon compte", s: "Action définitive", go: "delete" },
];

export default function Settings() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem("boom-user");
        const u = raw ? JSON.parse(raw) : null;
        // admin si email contient owner/admin ou flag local
        const flag = await AsyncStorage.getItem("boom-admin");
        setIsAdmin(flag === "true" || (u?.email || "").includes("admin") || (u?.username || "") === "owner");
      } catch (_) {}
    })();
  }, []);

  const clearCache = async () => {
    setBusy(true);
    try {
      const keys = await AsyncStorage.getAllKeys();
      // garder session essentielle
      const keep = new Set(["boom-logged", "boom-user", "boom-lang"]);
      const toRemove = keys.filter((k) => !keep.has(k) && !k.startsWith("sb-"));
      if (toRemove.length) await AsyncStorage.multiRemove(toRemove);
      Alert.alert("BOOM", "Cache nettoyé.");
    } catch (_) {
      Alert.alert("BOOM", "Impossible de vider le cache.");
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = async () => {
    Alert.alert("Supprimer le compte ?", "Action définitive", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: async () => {
          setBusy(true);
          try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user?.id) {
              // best-effort cleanup tables (RLS may limit)
              try { await supabase.from("likes").delete().eq("user_id", user.id); } catch (_) {}
              try { await supabase.from("comments").delete().eq("user_id", user.id); } catch (_) {}
              try { await supabase.from("follows").delete().or(`follower_id.eq.${user.id},following_id.eq.${user.id}`); } catch (_) {}
              try { await supabase.from("posts").delete().eq("user_id", user.id); } catch (_) {}
              try { await supabase.from("profiles").delete().eq("id", user.id); } catch (_) {}
            }
            await signOut();
            try {
              await AsyncStorage.multiRemove(["boom-logged", "boom-user", "boom-users", "boom-admin"]);
            } catch (_) {}
            router.replace("/");
          } catch (_) {
            try {
              await AsyncStorage.multiRemove(["boom-logged", "boom-user"]);
              router.replace("/");
            } catch (__) {}
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const logout = async () => {
    setBusy(true);
    try {
      await signOut();
    } catch (_) {}
    try {
      await AsyncStorage.multiRemove(["boom-logged", "boom-user"]);
    } catch (_) {}
    setBusy(false);
    router.replace("/");
  };

  const onPress = async (it) => {
    if (it.go === "soon") {
      return Alert.alert("BOOM", it.t + " : bientôt disponible");
    }
    if (it.go === "cache") return clearCache();
    if (it.go === "delete") return deleteAccount();
    if (it.go) {
      try { router.push(it.go); } catch (_) {
        Alert.alert("BOOM", "Page indisponible pour le moment");
      }
    }
  };

  const visible = ITEMS.filter((it) => !it.adminOnly || isAdmin);

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Paramètres</Text>
        <Text style={{ color: "#ff6a00", fontWeight: "900" }}>⚡</Text>
      </View>
      {busy && <ActivityIndicator color="#ff6a00" style={{ marginVertical: 8 }} />}
      <ScrollView>
        <View style={styles.apiBox}>
          <Text style={styles.apiTitle}>État des API</Text>
          {getApiStatus().map((a) => (
            <View key={a.id} style={styles.apiRow}>
              <Text style={styles.apiDot}>{a.ok ? "🟢" : "🔴"}</Text>
              <Text style={styles.apiName}>{a.name}</Text>
              <Text style={styles.apiHint}>{a.hint || (a.ok ? "OK" : "manquant")}</Text>
            </View>
          ))}
        </View>
        {visible.map((it) => (
          <TouchableOpacity key={it.t} style={styles.row} onPress={() => onPress(it)}>
            <View>
              <Text style={[styles.rt, it.go === "delete" && { color: "#ff3b30" }]}>{it.t}</Text>
              <Text style={styles.rs}>{it.s}</Text>
            </View>
            <Text style={{ color: "#666" }}>›</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.logout} onPress={logout}>
          <Text style={{ color: "#fff", fontWeight: "800" }}>Se déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 10, marginBottom: 8 },
  back: { color: "#fff", fontSize: 28 },
  title: { color: "#fff", fontWeight: "800", fontSize: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, marginHorizontal: 14, marginBottom: 10, borderRadius: 16, backgroundColor: "#141414", borderWidth: 1, borderColor: "#222" },
  rt: { color: "#fff", fontWeight: "700", fontSize: 16 },
  rs: { color: "#a3a3a3", fontSize: 13, marginTop: 3 },
  logout: { marginHorizontal: 16, marginTop: 8, marginBottom: 28, backgroundColor: "#ff6a00", borderRadius: 16, padding: 16, alignItems: "center" },
  apiBox: { margin: 14, padding: 16, backgroundColor: "#141414", borderRadius: 16, borderWidth: 1, borderColor: "#222" },
  apiTitle: { color: "#ff6a00", fontWeight: "800", marginBottom: 8, fontSize: 15 },
  apiRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  apiDot: { fontSize: 10, marginRight: 8 },
  apiName: { color: "#fff", flex: 1, fontSize: 15 },
  apiHint: { color: "#666", fontSize: 11 },
});
