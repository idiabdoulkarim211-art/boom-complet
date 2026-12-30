import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { toggleFollow } from "../../src/services/auth";
import { colors } from "../../src/theme/colors";

export default function Followers() {
  const params = useLocalSearchParams();
  const type = params.type === "following" ? "following" : "followers";
  const [userId, setUserId] = useState(params.userId || null);
  const [list, setList] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(type);

  useEffect(() => {
    if (userId) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setUserId(data.user.id);
      else setLoading(false);
    }).catch(() => setLoading(false));
  }, [userId]);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError("");
    try {
      if (tab === "followers") {
        const { data, error: e } = await supabase
          .from("follows")
          .select("id, follower_id, profiles:follower_id(id, username, full_name, avatar_url)")
          .eq("following_id", userId);
        if (e) throw e;
        setList((data || []).map((r) => ({ id: r.id, ...r.profiles })).filter((x) => x.id));
      } else {
        const { data, error: e } = await supabase
          .from("follows")
          .select("id, following_id, profiles:following_id(id, username, full_name, avatar_url)")
          .eq("follower_id", userId);
        if (e) throw e;
        setList((data || []).map((r) => ({ id: r.id, ...r.profiles })).filter((x) => x.id));
      }
    } catch (_) {
      setError("Impossible de charger la liste");
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [userId, tab]);

  useEffect(() => { load(); }, [load]);

  const filtered = list.filter((u) => {
    if (!q.trim()) return true;
    const n = q.toLowerCase();
    return (u.username || "").toLowerCase().includes(n) || (u.full_name || "").toLowerCase().includes(n);
  });

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
        <Text style={styles.title}>{tab === "followers" ? "Abonnés" : "Abonnements"}</Text>
        <View style={{ width: 28 }} />
      </View>
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === "followers" && styles.tabOn]} onPress={() => setTab("followers")}>
          <Text style={[styles.tabT, tab === "followers" && { color: "#fff" }]}>Abonnés</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === "following" && styles.tabOn]} onPress={() => setTab("following")}>
          <Text style={[styles.tabT, tab === "following" && { color: "#fff" }]}>Abonnements</Text>
        </TouchableOpacity>
      </View>
      <TextInput
        style={styles.search}
        placeholder="Chercher un pseudo ou un nom…"
        placeholderTextColor={colors.muted}
        value={q}
        onChangeText={setQ}
      />
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: 14, flexGrow: 1 }}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {error || (tab === "followers" ? "Aucun abonné pour le moment" : "Tu ne suis encore personne")}
            </Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.row} onPress={() => { try { router.push(`/profile/${item.id}`); } catch (_) {} }}>
              <View style={styles.av}>
                {item.avatar_url ? (
                  <Image source={{ uri: item.avatar_url }} style={styles.avImg} contentFit="cover" />
                ) : (
                  <Text style={styles.letter}>{(item.username || "?")[0].toUpperCase()}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.full_name || item.username || "—"}</Text>
                <Text style={styles.pseudo}>@{item.username || "—"}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, textAlign: "center", color: colors.text, fontWeight: "900", fontSize: 17 },
  tabs: { flexDirection: "row", margin: 14, gap: 8 },
  tab: { flex: 1, padding: 12, borderRadius: 12, backgroundColor: colors.card, alignItems: "center" },
  tabOn: { backgroundColor: colors.primary },
  tabT: { color: colors.muted, fontWeight: "700" },
  search: { marginHorizontal: 14, backgroundColor: colors.card, borderRadius: 12, padding: 12, color: colors.text, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  av: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.card2, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avImg: { width: 48, height: 48 },
  letter: { color: colors.primary, fontWeight: "800", fontSize: 18 },
  name: { color: colors.text, fontWeight: "700" },
  pseudo: { color: colors.muted, fontSize: 12 },
  empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
});
