import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { colors } from "../../src/theme/colors";

export default function Comments() {
  const { videoId, postId } = useLocalSearchParams();
  const id = postId || videoId || null;
  const [list, setList] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    if (!id) {
      setList([]);
      setLoading(false);
      setError("");
      return;
    }
    setError("");
    try {
      const { data, error: e } = await supabase
        .from("comments")
        .select("id, body, created_at, user_id, profiles(username, avatar_url, full_name)")
        .eq("post_id", id)
        .order("created_at", { ascending: true });
      if (e) throw e;
      setList(data || []);
    } catch (_) {
      setError("Impossible de charger les commentaires");
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const send = async () => {
    if (!text.trim() || sending) return;
    if (!user) {
      setError("Connecte-toi pour commenter");
      return;
    }
    if (!id) {
      setError("Publication introuvable");
      return;
    }
    setSending(true);
    const body = text.trim().slice(0, 300);
    setText("");
    try {
      const { error: e } = await supabase.from("comments").insert({
        post_id: id,
        user_id: user.id,
        body,
      });
      if (e) throw e;
      await load();
    } catch (_) {
      setText(body);
      setError("Envoi impossible, réessaie");
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.top}>
          <Text style={styles.title}>Commentaires ({list.length})</Text>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.close}>✕</Text></TouchableOpacity>
        </View>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
        ) : (
          <FlatList
            data={list}
            keyExtractor={(i) => String(i.id)}
            contentContainerStyle={{ padding: 14, flexGrow: 1 }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyT}>Sois le premier à commenter</Text>
              </View>
            }
            renderItem={({ item }) => {
              const p = item.profiles || {};
              const name = p.username || p.full_name || "utilisateur";
              return (
                <View style={styles.row}>
                  <View style={styles.av}>
                    {p.avatar_url ? (
                      <Image source={{ uri: p.avatar_url }} style={styles.avImg} contentFit="cover" />
                    ) : (
                      <Text style={styles.avLetter}>{(name[0] || "?").toUpperCase()}</Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.u}>@{name}</Text>
                    <Text style={styles.t}>{item.body}</Text>
                    <Text style={styles.meta}>
                      {item.created_at ? new Date(item.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}
        {!!error && <Text style={styles.err}>{error}</Text>}
        <View style={styles.bar}>
          <TextInput
            style={styles.input}
            placeholder={user ? "Ajouter un commentaire…" : "Connecte-toi pour commenter"}
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            editable={!!user}
            maxLength={300}
            onSubmitEditing={send}
          />
          <TouchableOpacity onPress={send} disabled={!text.trim() || sending}>
            <Text style={{ color: text.trim() ? colors.primary : colors.muted, fontWeight: "800" }}>
              {sending ? "…" : "Publier"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, marginBottom: 8, alignItems: "center" },
  title: { color: colors.text, fontWeight: "800", fontSize: 18 },
  close: { color: colors.text, fontSize: 22 },
  row: { flexDirection: "row", gap: 10, marginBottom: 14 },
  av: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.card2, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avImg: { width: 36, height: 36 },
  avLetter: { color: colors.primary, fontWeight: "800" },
  u: { color: colors.text, fontWeight: "700", fontSize: 13 },
  t: { color: colors.text, marginTop: 2 },
  meta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  bar: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, color: colors.text },
  empty: { alignItems: "center", marginTop: 40 },
  emptyT: { color: colors.muted },
  err: { color: colors.danger, textAlign: "center", padding: 8, fontSize: 12 },
});
