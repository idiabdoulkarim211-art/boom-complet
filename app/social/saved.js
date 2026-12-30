import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { colors } from "../../src/theme/colors";

export default function Saved() {
  const { width } = useWindowDimensions();
  const gap = 2;
  const col = 3;
  const size = (width - gap * (col - 1)) / col;
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null)).catch(() => setLoading(false));
  }, []);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setError("");
    try {
      // table saves optional — try then fallback empty
      const { data, error: e } = await supabase
        .from("saves")
        .select("id, post_id, created_at, posts(id, media_url, image_url, caption, media_type)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (e) {
        // table may not exist yet
        setList([]);
        if (e.code !== "42P01" && !String(e.message || "").includes("does not exist")) {
          setError("Impossible de charger les enregistrés");
        }
      } else {
        setList((data || []).map((s) => ({ saveId: s.id, ...(s.posts || {}) })).filter((p) => p.id));
      }
    } catch (_) {
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  if (!user && !loading) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Text style={styles.title}>Enregistrés</Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={styles.empty}>
          <Text style={styles.emptyT}>Connecte-toi pour voir tes enregistrés</Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.replace("/")}><Text style={styles.btnT}>Se connecter</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
        <Text style={styles.title}>Enregistrés{list.length ? ` (${list.length})` : ""}</Text>
        <View style={{ width: 28 }} />
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(i) => String(i.id)}
          numColumns={3}
          contentContainerStyle={{ flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyT}>{error || "Rien d'enregistré pour le moment"}</Text>
              <Text style={styles.hint}>Quand tu enregistreras une vidéo, elle apparaîtra ici</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={{ width: size, height: size * 1.3, margin: gap / 2 }}>
              <Image
                source={{ uri: item.media_url || item.image_url }}
                style={{ width: "100%", height: "100%", backgroundColor: colors.card }}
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
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, marginBottom: 8 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, textAlign: "center", color: colors.text, fontWeight: "900", fontSize: 17 },
  empty: { alignItems: "center", marginTop: 60, padding: 24 },
  emptyT: { color: colors.text, fontWeight: "700", textAlign: "center" },
  hint: { color: colors.muted, marginTop: 8, textAlign: "center" },
  btn: { marginTop: 16, backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12 },
  btnT: { color: "#fff", fontWeight: "800" },
});
