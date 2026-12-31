import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, Alert, Share, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { translateText } from "../../src/services/news";
import { colors } from "../../src/theme/colors";

const LANGS = [
  { id: "fr", label: "Français" },
  { id: "ha", label: "Hausa" },
  { id: "dje", label: "Zarma" },
  { id: "ff", label: "Fulfulde" },
  { id: "bm", label: "Bambara" },
  { id: "wo", label: "Wolof" },
  { id: "ar", label: "Arabe" },
  { id: "en", label: "Anglais" },
];

export default function TranslateScreen() {
  const [from, setFrom] = useState("fr");
  const [to, setTo] = useState("ha");
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    AsyncStorage.getItem("boom-translate-to").then((v) => { if (v) setTo(v); }).catch(() => {});
    AsyncStorage.getItem("boom-translate-hist").then((v) => {
      try { if (v) setHistory(JSON.parse(v)); } catch (_) {}
    }).catch(() => {});
  }, []);

  const swap = () => {
    setFrom(to);
    setTo(from);
    setText(result);
    setResult(text);
  };

  const run = async () => {
    if (!text.trim()) {
      Alert.alert("BOOM", "Écris ton texte d'abord");
      return;
    }
    if (from === to) {
      Alert.alert("BOOM", "Choisis une autre langue");
      return;
    }
    setLoading(true);
    try {
      const out = await translateText(text.trim(), to);
      if (!out || out === text.trim()) {
        // if same, still show but warn
      }
      setResult(out);
      const h = [{ text: text.trim(), result: out, to }, ...history].slice(0, 5);
      setHistory(h);
      AsyncStorage.setItem("boom-translate-hist", JSON.stringify(h)).catch(() => {});
      AsyncStorage.setItem("boom-translate-to", to).catch(() => {});
    } catch (_) {
      Alert.alert("BOOM", "Traduction impossible, vérifie ta connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={{ position: "absolute", top: 8, right: 16, zIndex: 10 }}>
        <TouchableOpacity onPress={() => { try { require("expo-router").router.push("/settings"); } catch (_) {} }} hitSlop={10}>
          <Text style={{ fontSize: 18 }}>⚙️</Text>
        </TouchableOpacity>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Traduction</Text>
            <Text style={styles.sub}>Français, Hausa, Zarma et plus, en 2 secondes</Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <Text style={styles.label}>De</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {LANGS.map((l) => (
              <TouchableOpacity key={l.id} style={[styles.pill, from === l.id && styles.pillOn]} onPress={() => setFrom(l.id)}>
                <Text style={[styles.pillT, from === l.id && { color: "#fff" }]}>{l.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={styles.swap} onPress={swap}><Text style={{ color: "#fff", fontWeight: "800" }}>⇄</Text></TouchableOpacity>
          <Text style={styles.label}>Vers</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {LANGS.map((l) => (
              <TouchableOpacity key={l.id} style={[styles.pill, to === l.id && styles.pillOn]} onPress={() => setTo(l.id)}>
                <Text style={[styles.pillT, to === l.id && { color: "#fff" }]}>{l.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TextInput
            style={styles.input}
            placeholder="Écris ici…"
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={500}
          />
          <Text style={styles.counter}>{text.length}/500</Text>
          {!!result && (
            <View style={styles.result}>
              <Text style={styles.resultT}>{result}</Text>
              <View style={styles.row}>
                <TouchableOpacity onPress={() => Share.share({ message: result })}><Text style={styles.link}>Partager</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => Share.share({ message: result })}><Text style={styles.link}>Copier</Text></TouchableOpacity>
              </View>
            </View>
          )}
          {history.length > 0 && (
            <>
              <Text style={styles.label}>Historique</Text>
              {history.map((h, i) => (
                <TouchableOpacity key={i} style={styles.hist} onPress={() => { setText(h.text); setResult(h.result); setTo(h.to); }}>
                  <Text style={styles.histT} numberOfLines={1}>{h.text} → {h.result}</Text>
                </TouchableOpacity>
              ))}
            </>
          )}
        </ScrollView>
        <TouchableOpacity style={styles.btn} onPress={run} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnT}>Traduire</Text>}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 },
  back: { color: colors.text, fontSize: 26 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  title: { color: colors.text, fontWeight: "900", fontSize: 18 },
  sub: { color: colors.muted, fontSize: 12 },
  label: { color: colors.text, fontWeight: "700", marginTop: 12, marginBottom: 6 },
  pill: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillT: { color: colors.muted, fontWeight: "600" },
  swap: { alignSelf: "center", backgroundColor: colors.card2, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", marginVertical: 8 },
  input: { backgroundColor: colors.card, borderRadius: 12, padding: 14, color: colors.text, minHeight: 100, textAlignVertical: "top" },
  counter: { color: colors.muted, fontSize: 11, textAlign: "right" },
  result: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginTop: 12, borderWidth: 1, borderColor: colors.border },
  resultT: { color: colors.text, fontSize: 16, lineHeight: 24 },
  row: { flexDirection: "row", gap: 16, marginTop: 10 },
  link: { color: colors.primary, fontWeight: "700" },
  hist: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.card2 },
  histT: { color: colors.muted },
  btn: { margin: 16, backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
