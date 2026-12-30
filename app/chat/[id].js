import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { colors } from "../../src/theme/colors";

async function pickChatPhoto() {
  try {
    const ImagePicker = require("expo-image-picker");
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (lib.status !== "granted") return null;
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaType ? [ImagePicker.MediaType.Images] : ImagePicker.MediaTypeOptions?.Images,
        quality: 0.8,
      });
      if (res.canceled || !res.assets?.[0]) return null;
      return res.assets[0].uri;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (res.canceled || !res.assets?.[0]) return null;
    return res.assets[0].uri;
  } catch (_) {
    return null;
  }
}


export default function ChatThread() {
  const { id } = useLocalSearchParams();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    try {
      const { data, error: e } = await supabase
        .from("messages")
        .select("id, body, sender_id, created_at")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true })
        .limit(100);
      if (e) {
        if (e.code !== "42P01") setError("Discussion pas encore active");
        setMessages([]);
      } else setMessages(data || []);
    } catch (_) {
      setError("Impossible de charger");
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const sendPhoto = async () => {
    if (!user || !id) return;
    const uri = await pickChatPhoto();
    if (!uri) return;
    try {
      await supabase.from("messages").insert({
        conversation_id: id,
        sender_id: user.id,
        body: "[photo] " + uri,
      });
      load();
    } catch (_) {}
  };

  const send = async () => {
    if (!text.trim() || !user || !id) return;
    const body = text.trim();
    setText("");
    try {
      const { error: e } = await supabase.from("messages").insert({
        conversation_id: id,
        sender_id: user.id,
        body,
      });
      if (e) {
        setText(body);
        setError("Échec d'envoi");
        return;
      }
      load();
    } catch (_) {
      setText(body);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Text style={styles.title}>Discussion</Text>
<TouchableOpacity onPress={() => { try { router.push({ pathname: "/calls/video", params: { callID: String(id || "boom_call") } }); } catch (_) {} }} hitSlop={10}><Text style={{ fontSize: 18 }}>📹</Text></TouchableOpacity>
<TouchableOpacity onPress={() => { try { router.push({ pathname: "/calls/voice", params: { callID: String(id || "boom_call") } }); } catch (_) {} }} hitSlop={10}><Text style={{ fontSize: 18 }}>📞</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }} hitSlop={10}>
            <Text style={{ fontSize: 18 }}>⚙️</Text>
          </TouchableOpacity>
        </View>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(i) => String(i.id)}
            contentContainerStyle={{ padding: 14, flexGrow: 1 }}
            ListEmptyComponent={
              <Text style={styles.empty}>{error || "Aucun message. Écris le premier."}</Text>
            }
            renderItem={({ item }) => {
              const mine = user && item.sender_id === user.id;
              return (
                <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  <Text style={{ color: mine ? "#fff" : colors.text }}>{item.body}</Text>
                </View>
              );
            }}
          />
        )}
        <View style={styles.bar}>
          <TouchableOpacity onPress={sendPhoto} hitSlop={8} style={{ paddingHorizontal: 6 }}>
            <Text style={{ fontSize: 22 }}>📷</Text>
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="Message…"
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            onSubmitEditing={send}
          />
          <TouchableOpacity onPress={send}>
            <Text style={{ color: text.trim() ? colors.primary : colors.muted, fontWeight: "800" }}>Envoyer</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, textAlign: "center", color: colors.text, fontWeight: "900" },
  empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
  bubble: { maxWidth: "80%", padding: 12, borderRadius: 16, marginBottom: 8 },
  mine: { alignSelf: "flex-end", backgroundColor: colors.primary },
  theirs: { alignSelf: "flex-start", backgroundColor: colors.card },
  bar: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, color: colors.text },
});
