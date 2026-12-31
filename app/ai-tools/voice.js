import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, Alert, Share,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { colors } from "../../src/theme/colors";

const LANGS = ["Auto", "Hausa", "Zarma", "Français", "Fulfulde", "Arabe", "Anglais"];

export default function VoiceAI() {
  const [lang, setLang] = useState("Auto");
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [sec, setSec] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem("boom-voice-lang").then((v) => { if (v) setLang(v); }).catch(() => {});
  }, []);

  useEffect(() => {
    let t;
    if (listening) {
      t = setInterval(() => setSec((s) => s + 1), 1000);
    } else setSec(0);
    return () => clearInterval(t);
  }, [listening]);

  const toggle = () => {
    // Pas de module speech natif garanti en Expo Go — mode honnête
    if (!listening) {
      Alert.alert(
        "BOOM",
        "Voix pas disponible sur ce téléphone pour l'instant, écris ton texte",
        [{ text: "Écrire", onPress: () => setListening(false) }, { text: "OK" }]
      );
      setListening(false);
      return;
    }
    setListening(false);
  };

  const useText = async () => {
    if (!text.trim()) {
      Alert.alert("BOOM", "Écris ou dicte un texte d'abord");
      return;
    }
    try { await Share.share({ message: text.trim() }); } catch (_) {}
    try { router.back(); } catch (_) {}
  };

  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");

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
            <Text style={styles.title}>AI Vocal</Text>
            <Text style={styles.sub}>Parle, Boom écrit pour toi</Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, alignItems: "center" }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ alignSelf: "stretch" }}>
            {LANGS.map((l) => (
              <TouchableOpacity key={l} style={[styles.pill, lang === l && styles.pillOn]} onPress={() => { setLang(l); AsyncStorage.setItem("boom-voice-lang", l).catch(() => {}); }}>
                <Text style={[styles.pillT, lang === l && { color: "#fff" }]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={[styles.mic, listening && styles.micOn]} onPress={toggle}>
            <Text style={{ fontSize: 40 }}>{listening ? "⏹" : "🎤"}</Text>
          </TouchableOpacity>
          <Text style={styles.timer}>{listening ? `Écoute... ${mm}:${ss}` : "Appuie pour parler"}</Text>
          <TextInput
            style={styles.input}
            placeholder="Ou écris ici…"
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            multiline
          />
          <View style={styles.row}>
            {["Bonjour, comment ça va ?", "Sannu, yaya kake?", "Fofo, man antay?"].map((x) => (
              <TouchableOpacity key={x} style={styles.idea} onPress={() => setText(x)}>
                <Text style={styles.ideaT}>{x}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
        <TouchableOpacity style={styles.btn} onPress={useText}><Text style={styles.btnT}>Utiliser ce texte</Text></TouchableOpacity>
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
  pill: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border, marginRight: 8, marginTop: 8 },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillT: { color: colors.muted, fontWeight: "600" },
  mic: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", marginTop: 28, borderWidth: 3, borderColor: colors.border },
  micOn: { borderColor: colors.primary, backgroundColor: "rgba(255,106,0,0.15)" },
  timer: { color: colors.muted, marginTop: 12, marginBottom: 16 },
  input: { alignSelf: "stretch", backgroundColor: colors.card, borderRadius: 12, padding: 14, color: colors.text, minHeight: 90, textAlignVertical: "top" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, alignSelf: "stretch" },
  idea: { backgroundColor: colors.card2, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8 },
  ideaT: { color: colors.muted, fontSize: 12 },
  btn: { margin: 16, backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "800" },
});
