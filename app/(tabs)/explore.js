import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput,
  ActivityIndicator, RefreshControl, useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

export default function Explore() {
  const { width } = useWindowDimensions();
  const size = Math.floor((width - 4) / 3);
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { fetchFeed } = require("../../src/services/posts");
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
    ? items.filter((i) => {
        const c = (i.caption || "").toLowerCase();
        const u = (i.profiles?.username || "").toLowerCase();
        const n = q.toLowerCase();
        return c.includes(n) || u.includes(n);
      })
    : items;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <Text style={styles.title}>Explorer</Text>
        <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }}>
          <Text style={{ fontSize: 18 }}>⚙️</Text>
        </TouchableOpacity>
      </View>
      <TextInput
        style={styles.search}
        placeholder="Rechercher…"
        placeholderTextColor="#666"
        value={q}
        onChangeText={setQ}
      />
      {loading ? (
        <ActivityIndicator color="#ff6a00" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(i) => String(i.id)}
          numColumns={3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(); }}
              tintColor="#ff6a00"
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyT}>{error || "Rien a explorer pour le moment"}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={{ width: size, height: size * 1.3, margin: 0.5 }}>
              <Image
                source={{ uri: item.media_url || item.image_url }}
                style={{ width: "100%", height: "100%", backgroundColor: "#141414" }}
                contentFit="cover"
              />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14 },
  title: { color: "#fff", fontWeight: "900", fontSize: 20 },
  search: { margin: 12, backgroundColor: "#141414", borderRadius: 12, padding: 12, color: "#fff" },
  empty: { alignItems: "center", marginTop: 60, padding: 24 },
  emptyT: { color: "#666", textAlign: "center" },
});
