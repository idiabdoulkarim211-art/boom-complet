import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { supabase } from "../src/lib/supabase";
import { colors } from "../src/theme/colors";

export default function Notifications() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setList([]);
        setLoading(false);
        return;
      }
      const { data, error: e } = await supabase
        .from("notifications")
        .select("id, type, body, created_at, from_user, read, profiles:from_user(username, avatar_url)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (e) {
        if (e.code === "42P01" || String(e.message || "").includes("does not exist")) setList([]);
        else throw e;
      } else setList(data || []);
    } catch (_) {
      setError("Impossible de charger les notifications");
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
        <Text style={styles.title}>Notifications</Text>
        <Image source={require("../assets/logo.png")} style={styles.logo} contentFit="contain" />
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: 14, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyT}>{error || "Aucune notification"}</Text>
              <Text style={styles.hint}>Likes, abonnements et commentaires apparaîtront ici</Text>
            </View>
          }
          renderItem={({ item }) => {
            const p = item.profiles || {};
            return (
              <View style={[styles.row, !item.read && styles.unread]}>
                <View style={styles.av}>
                  {p.avatar_url ? (
                    <Image source={{ uri: p.avatar_url }} style={styles.avImg} contentFit="cover" />
                  ) : (
                    <Text style={styles.letter}>{(p.username || "?")[0].toUpperCase()}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.body}>{item.body || item.type}</Text>
                  <Text style={styles.meta}>
                    {item.created_at ? new Date(item.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}
                  </Text>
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
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, textAlign: "center", color: colors.text, fontWeight: "900", fontSize: 20 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  empty: { alignItems: "center", marginTop: 60, padding: 24 },
  emptyT: { color: colors.text, fontWeight: "700", fontSize: 18 },
  hint: { color: colors.muted, marginTop: 8, textAlign: "center" },
  row: { flexDirection: "row", gap: 12, padding: 14, marginBottom: 10, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.card2 },
  unread: { backgroundColor: "rgba(255,106,0,0.10)", borderLeftWidth: 3, borderLeftColor: colors.primary },
  av: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.card2, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avImg: { width: 48, height: 48 },
  letter: { color: colors.primary, fontWeight: "800", fontSize: 18 },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 4 },
});
