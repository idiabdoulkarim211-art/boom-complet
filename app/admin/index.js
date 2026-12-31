import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  RefreshControl, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { colors } from "../../src/theme/colors";

function SkeletonCard() {
  return <View style={[styles.card, { opacity: 0.4, height: 88 }]} />;
}

export default function Admin() {
  const [allowed, setAllowed] = useState(null); // null loading, false denied, true ok
  const [stats, setStats] = useState({ users: null, posts: null, reports: null, hasReports: false });
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentPosts, setRecentPosts] = useState([]);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const checkAdmin = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setAllowed(false);
        return false;
      }
      const { data: prof } = await supabase.from("profiles").select("id, username, role, is_admin").eq("id", user.id).maybeSingle();
      const ok = !!(prof?.is_admin === true || prof?.role === "admin" || prof?.role === "owner");
      // local override for owner during launch
      if (!ok) {
        try {
          const flag = await (await import("@react-native-async-storage/async-storage")).default.getItem("boom-admin");
          if (flag === "true") {
            setAllowed(true);
            return true;
          }
        } catch (_) {}
      }
      setAllowed(ok);
      return ok;
    } catch (_) {
      setAllowed(false);
      return false;
    }
  }, []);

  const load = useCallback(async () => {
    setError("");
    const ok = await checkAdmin();
    if (!ok) return;
    try {
      const [u, p] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("posts").select("*", { count: "exact", head: true }),
      ]);
      let reportsCount = null;
      let hasReports = false;
      try {
        const r = await supabase.from("reports").select("*", { count: "exact", head: true });
        if (!r.error) {
          hasReports = true;
          reportsCount = r.count ?? 0;
        }
      } catch (_) {}

      setStats({
        users: u.count ?? 0,
        posts: p.count ?? 0,
        reports: reportsCount,
        hasReports,
      });

      const { data: ru } = await supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url, created_at")
        .order("created_at", { ascending: false })
        .limit(5);
      setRecentUsers(ru || []);

      const { data: rp } = await supabase
        .from("posts")
        .select("id, caption, media_url, image_url, created_at, profiles(username, avatar_url)")
        .order("created_at", { ascending: false })
        .limit(5);
      setRecentPosts(rp || []);
    } catch (_) {
      setError("Impossible de charger, vérifie ta connexion");
      setStats({ users: null, posts: null, reports: null, hasReports: false });
    } finally {
      setRefreshing(false);
    }
  }, [checkAdmin]);

  useEffect(() => { load(); }, [load]);

  const back = () => {
    try { router.back(); } catch (_) { router.replace("/(tabs)/index"); }
  };

  if (allowed === null) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (!allowed) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <TouchableOpacity onPress={back} style={styles.backBtn}><Text style={styles.back}>←</Text></TouchableOpacity>
        <View style={styles.deny}>
          <Image source={require("../../assets/logo.png")} style={styles.logoBig} contentFit="contain" />
          <Text style={styles.denyT}>Accès réservé aux admins</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={back}><Text style={styles.back}>←</Text></TouchableOpacity>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Admin BOOM</Text>
          <Text style={styles.sub}>Vue d'ensemble</Text>
        </View>
        <TouchableOpacity onPress={() => { setRefreshing(true); load(); }}>
          <Text style={{ color: colors.primary, fontWeight: "700" }}>Actualiser</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      >
        {error ? (
          <View style={styles.errBox}>
            <Text style={styles.errT}>{error}</Text>
            <TouchableOpacity style={styles.retry} onPress={load}><Text style={styles.retryT}>Réessayer</Text></TouchableOpacity>
          </View>
        ) : stats.users === null ? (
          <>
            <SkeletonCard /><SkeletonCard /><SkeletonCard />
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.card} onPress={() => { try { router.push("/search"); } catch (_) {} }}>
              <View style={styles.iconCircle}><Text style={{ fontSize: 22 }}>👥</Text></View>
              <Text style={styles.n}>{stats.users}</Text>
              <Text style={styles.l}>Utilisateurs</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.card} onPress={() => { try { router.push("/(tabs)/explore"); } catch (_) {} }}>
              <View style={styles.iconCircle}><Text style={{ fontSize: 22 }}>🎬</Text></View>
              <Text style={styles.n}>{stats.posts}</Text>
              <Text style={styles.l}>Vidéos / posts</Text>
            </TouchableOpacity>
            {stats.hasReports && (
              <View style={styles.card}>
                <View style={styles.iconCircle}><Text style={{ fontSize: 22 }}>🚩</Text></View>
                <Text style={styles.n}>{stats.reports ?? 0}</Text>
                <Text style={styles.l}>Signalements</Text>
              </View>
            )}

            <Text style={styles.section}>Activité récente</Text>
            <Text style={styles.sectionSub}>Derniers utilisateurs</Text>
            {recentUsers.map((u) => (
              <View key={u.id} style={styles.row}>
                <Image
                  source={{ uri: u.avatar_url || undefined }}
                  style={styles.av}
                  contentFit="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>{u.full_name || u.username || "—"}</Text>
                  <Text style={styles.rowMeta}>@{u.username}</Text>
                </View>
                <Text style={styles.rowMeta}>
                  {u.created_at ? new Date(u.created_at).toLocaleDateString("fr-FR") : ""}
                </Text>
              </View>
            ))}
            <Text style={[styles.sectionSub, { marginTop: 16 }]}>Derniers posts</Text>
            {recentPosts.map((p) => (
              <View key={p.id} style={styles.row}>
                <Image source={{ uri: p.media_url || p.image_url }} style={styles.thumb} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName} numberOfLines={1}>{p.caption || "Sans légende"}</Text>
                  <Text style={styles.rowMeta}>@{p.profiles?.username || "—"}</Text>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10, marginBottom: 4 },
  backBtn: { padding: 14 },
  back: { color: colors.text, fontSize: 26 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  logoBig: { width: 72, height: 72, marginBottom: 16 },
  title: { color: colors.text, fontWeight: "900", fontSize: 18 },
  sub: { color: colors.muted, fontSize: 12 },
  deny: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  denyT: { color: colors.text, fontSize: 16, fontWeight: "700", textAlign: "center" },
  card: {
    backgroundColor: colors.card, borderRadius: 16, padding: 18, marginBottom: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  iconCircle: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,106,0,0.15)",
    alignItems: "center", justifyContent: "center", marginBottom: 10,
  },
  n: { color: colors.primary, fontSize: 28, fontWeight: "900" },
  l: { color: colors.muted, marginTop: 4, fontSize: 14 },
  section: { color: colors.text, fontWeight: "800", fontSize: 16, marginTop: 12, marginBottom: 8 },
  sectionSub: { color: colors.muted, fontSize: 12, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  av: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card2 },
  thumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: colors.card2 },
  rowName: { color: colors.text, fontWeight: "600" },
  rowMeta: { color: colors.muted, fontSize: 12 },
  errBox: { backgroundColor: colors.card, borderRadius: 14, padding: 16, alignItems: "center" },
  errT: { color: colors.text, textAlign: "center", marginBottom: 12 },
  retry: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12 },
  retryT: { color: "#fff", fontWeight: "800" },
});
