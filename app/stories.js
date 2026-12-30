import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Dimensions,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { supabase } from "../src/lib/supabase";
import { colors } from "../src/theme/colors";

const { width, height } = Dimensions.get("window");

export default function Stories() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const { data, error: e } = await supabase
        .from("stories")
        .select("id, media_url, user_id, created_at, profiles(username, avatar_url, full_name)")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(50);
      if (e) {
        if (e.code === "42P01" || String(e.message || "").includes("does not exist")) {
          setList([]);
        } else throw e;
      } else {
        setList(data || []);
      }
    } catch (_) {
      setError("Impossible de charger les stories");
      setList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
        <Text style={styles.title}>Stories</Text>
        <View style={{ width: 28 }} />
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : list.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyT}>{error || "Aucune story pour le moment"}</Text>
          <Text style={styles.hint}>Quand tes amis publieront des stories, elles apparaîtront ici</Text>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(i) => String(i.id)}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => {
            const p = item.profiles || {};
            return (
              <View style={styles.slide}>
                <Image source={{ uri: item.media_url }} style={styles.img} contentFit="cover" />
                <View style={styles.overlay}>
                  <Text style={styles.user}>@{p.username || "—"}</Text>
                </View>
              </View>
            );
          }}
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
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyT: { color: colors.text, fontWeight: "700", textAlign: "center" },
  hint: { color: colors.muted, marginTop: 8, textAlign: "center" },
  slide: { width, height: height * 0.8 },
  img: { width: "100%", height: "100%", backgroundColor: colors.card },
  overlay: { position: "absolute", top: 20, left: 16 },
  user: { color: "#fff", fontWeight: "800", textShadowColor: "#000", textShadowRadius: 4 },
});
