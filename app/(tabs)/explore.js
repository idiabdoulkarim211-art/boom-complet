import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput,
  ActivityIndicator, RefreshControl, useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { fetchFeed } from "../../src/services/posts";
import { colors } from "../../src/theme/colors";

export default function Explore() {
  const { width } = useWindowDimensions();
  const size = (width - 36) / 3;
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetchFeed(60, 0);
      const list = res?.items || (Array.isArray(res) ? res : []);
      setItems(list);
      if (res?.error) setError(res.error);
    } catch (_) {
      setError("Impossible de charger");
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = q.trim()
    ? items.filter((i) => (i.caption || "").toLowerCase().includes(q.toLowerCase()) || (i.profiles?.username || "").toLowerCase().includes(q.toLowerCase()))
    : items;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <Text style={styles.title}>Explorer</Text>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
      </View>
      <TextInput style={styles.search} placeholder="Rechercher…" placeholderTextColor={colors.muted} value={q} onChangeText={setQ} />
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => String(i.id)}
          numColumns={3}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyT}>{error || "Rien à explorer pour le moment"}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={{ width: size, height: size * 1.3, margin: 3 }}>
              <Image
                source={{ uri: item.media_url || item.image_url }}
                style={{ width: "100%", height: "100%", backgroundColor: colors.card, borderRadius: 12 }}
                contentFit="cover"
              />
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, justifyContent: "space-between" },
  title: { color: colors.text, fontWeight: "900", fontSize: 20, flex: 1 },
  logo: { width: 44, height: 44, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 10 },
  search: { marginHorizontal: 16, marginTop: 8, marginBottom: 12, backgroundColor: colors.card, borderRadius: 16, padding: 14, color: colors.text, fontSize: 15 },
  empty: { alignItems: "center", marginTop: 60, padding: 24 },
  emptyT: { color: colors.muted, textAlign: "center", fontSize: 16 },
});
