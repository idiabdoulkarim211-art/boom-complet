import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Image } from "expo-image";
import { askGemini } from "../../src/services/gemini";
import { colors } from "../../src/theme/colors";

const TOOLS = [
  { t: "Vocal", go: "/ai-tools/voice" },
  { t: "Traduire", go: "/ai-tools/translate" },
  { t: "Sous-titres", go: "/ai-tools/captions" },
  { t: "Légende", go: "/ai-tools/caption-help" },
  { t: "Musique #", go: "/ai-tools/music-tags" },
  { t: "Pronostic", go: "/ai-tools/match-pred" },
];

async function askAI(prompt) {
  const { text, error } = await askGemini(
    "Tu es Boom AI, assistant de l'app BOOM. Réponds en français, clair et court.\n\n" + prompt
  );
  if (text) return text;
  throw new Error(error || "Impossible de répondre.");
}

export default function AI() {
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const [msgs, setMsgs] = useState([
    { id: "0", role: "ai", text: "Salut ! Boom AI ⚡ — texte ou vocal, toutes langues." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try { listRef.current?.scrollToEnd?.({ animated: true }); } catch (_) {}
  }, [msgs]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMsgs((m) => [...m, { id: String(Date.now()), role: "user", text }]);
    setLoading(true);
    try {
      const reply = await askAI(text);
      setMsgs((m) => [...m, { id: String(Date.now() + 1), role: "ai", text: reply }]);
    } catch (e) {
      setMsgs((m) => [
        ...m,
        { id: String(Date.now() + 1), role: "ai", text: e?.message || "Impossible de répondre. Vérifie ta connexion." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onTool = (x) => {
    try {
      router.push(x.go);
    } catch (_) {
      Alert.alert("BOOM", x.t + " : bientôt disponible");
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, marginBottom: 8 }}>
        <Text style={[styles.title, { flex: 1, paddingHorizontal: 0, marginBottom: 0 }]}>Boom AI</Text>
        <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }} hitSlop={12}>
          <Text style={{ fontSize: 20 }}>⚙️</Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tools} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>
        {TOOLS.map((x) => (
          <TouchableOpacity key={x.t} style={styles.tool} onPress={() => onTool(x)}>
            <Text style={styles.toolT}>{x.t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <FlatList
        ref={listRef}
        data={msgs}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 12 }}
        onContentSizeChange={() => { try { listRef.current?.scrollToEnd?.({ animated: true }); } catch (_) {} }}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === "user" ? styles.user : styles.ai]}>
            <Text style={styles.bt}>{item.text}</Text>
          </View>
        )}
        ListFooterComponent={loading ? <Text style={styles.loading}>Boom AI écrit...</Text> : null}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
          <TextInput
            style={styles.input}
            placeholder="Écris à Boom AI..."
            placeholderTextColor="#666"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={send}
            editable={!loading}
          />
          <TouchableOpacity style={[styles.send, loading && { opacity: 0.5 }]} onPress={send} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", fontWeight: "800" }}>↑</Text>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  title: { color: "#ff6a00", fontWeight: "900", fontSize: 22, paddingHorizontal: 16, marginBottom: 8 },
  tools: { maxHeight: 44, marginBottom: 4 },
  tool: { backgroundColor: "#141414", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: "#2a2a2a", marginRight: 8 },
  toolT: { color: "#fff", fontWeight: "600", fontSize: 13 },
  bubble: { maxWidth: "85%", borderRadius: 14, padding: 12, marginBottom: 10 },
  user: { alignSelf: "flex-end", backgroundColor: "#ff6a00" },
  ai: { alignSelf: "flex-start", backgroundColor: "#141414" },
  bt: { color: "#fff", fontSize: 15 },
  loading: { color: "#888", fontStyle: "italic", marginTop: 4 },
  bar: { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#1a1a1a" },
  input: { flex: 1, backgroundColor: "#141414", borderRadius: 22, paddingHorizontal: 16, color: "#fff", paddingVertical: 10 },
  send: { backgroundColor: "#ff6a00", width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
