import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { colors } from "../../src/theme/colors";

function norm(s) {
  return (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export default function ChatList() {
  const [q, setQ] = useState("");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setData([]);
        return;
      }
      const { data: rows, error: err } = await supabase
        .from("conversations")
        .select("id, last_message, updated_at, user_a, user_b")
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
        .order("updated_at", { ascending: false })
        .limit(50);
      if (err) {
        if (err.code !== "42P01") setError("Impossible de charger les discussions");
        setData([]);
        return;
      }
      setData(rows || []);
    } catch (_) {
      setError("Impossible de charger les discussions");
      setData([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const n = norm(q);
    if (!n) return data;
    return data.filter((c) => norm(c.last_message).includes(n));
  }, [data, q]);

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <Text style={styles.title}>Discussions</Text>
        <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }} hitSlop={10} style={{ marginRight: 10 }}>
          <Text style={{ fontSize: 18 }}>⚙️</Text>
        </TouchableOpacity>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
      </View>
      <TextInput style={styles.search} placeholder="Rechercher…" placeholderTextColor={colors.muted} value={q} onChangeText={setQ} />
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => String(i.id)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyT}>{error || "Aucune discussion"}</Text>
              <Text style={styles.hint}>Tes messages avec d'autres personnes Boom apparaîtront ici</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.row} onPress={() => router.push(`/chat/${item.id}`)}>
              <View style={styles.av}><Text style={styles.letter}>💬</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{item.last_message || "Conversation"}</Text>
                <Text style={styles.meta}>
                  {item.updated_at ? new Date(item.updated_at).toLocaleDateString("fr-FR") : ""}
                </Text>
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
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10 },
  title: { flex: 1, color: colors.text, fontWeight: "900", fontSize: 20 },
  logo: { width: 44, height: 44, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 10 },
  search: { marginHorizontal: 16, marginTop: 8, marginBottom: 12, backgroundColor: colors.card, borderRadius: 16, padding: 14, color: colors.text, fontSize: 15 },
  empty: { alignItems: "center", marginTop: 60, padding: 24 },
  emptyT: { color: colors.text, fontWeight: "700", fontSize: 18 },
  hint: { color: colors.muted, marginTop: 8, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, marginBottom: 10, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.card2 },
  av: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.card2, alignItems: "center", justifyContent: "center" },
  letter: { fontSize: 18 },
  name: { color: colors.text, fontWeight: "700", fontSize: 16 },
  meta: { color: colors.muted, fontSize: 13 },
});
