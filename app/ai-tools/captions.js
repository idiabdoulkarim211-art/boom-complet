import React, { useState, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, Alert, Share,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { colors } from "../../src/theme/colors";

const LANGS = ["Français", "Hausa", "Zarma", "Fulfulde", "Arabe", "Anglais"];
const STYLES = [
  { id: "boom", label: "Boom orange", color: colors.primary },
  { id: "white", label: "Blanc simple", color: "#fff" },
  { id: "outline", label: "Contour noir", color: "#fff" },
];
const SIZES = ["Petit", "Moyen", "Grand"];

function splitToSubs(text) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let i = 0;
  let t = 0;
  while (i < words.length) {
    const chunk = words.slice(i, i + 5).join(" ");
    const mm = String(Math.floor(t / 60)).padStart(2, "0");
    const ss = String(t % 60).padStart(2, "0");
    lines.push({ time: `${mm}:${ss}`, text: chunk });
    i += 5;
    t += 3;
  }
  return lines;
}

export default function Captions() {
  const [text, setText] = useState("");
  const [lang, setLang] = useState("Français");
  const [style, setStyle] = useState("boom");
  const [size, setSize] = useState("Moyen");
  const [subs, setSubs] = useState([]);

  useEffect(() => {
    AsyncStorage.getItem("boom-caption-lang").then((v) => { if (v) setLang(v); }).catch(() => {});
  }, []);

  const build = () => {
    if (!text.trim()) {
      Alert.alert("BOOM", "Colle ton texte ou décris ta vidéo pour créer les sous-titres");
      return;
    }
    setSubs(splitToSubs(text));
  };

  const apply = async () => {
    if (!subs.length) {
      Alert.alert("BOOM", "Crée d'abord les sous-titres");
      return;
    }
    const srt = subs.map((s, i) => `${i + 1}\n${s.time},000 --> ${s.time},999\n${s.text}\n`).join("\n");
    try { await Share.share({ message: srt }); } catch (_) {}
    try { router.back(); } catch (_) {}
  };

  const fontSize = size === "Petit" ? 14 : size === "Grand" ? 22 : 17;
  const subColor = STYLES.find((s) => s.id === style)?.color || "#fff";

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Sous-titres auto</Text>
            <Text style={styles.sub}>Tes vidéos, comprises par tout le monde</Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <View style={styles.phone}>
            <Text style={{ color: "#666", marginBottom: 8 }}>▶ Aperçu</Text>
            {subs.length === 0 ? (
              <Text style={{ color: "#555", textAlign: "center" }}>Les sous-titres apparaissent ici</Text>
            ) : (
              subs.slice(0, 3).map((s, i) => (
                <Text key={i} style={{ color: subColor, fontSize, fontWeight: "800", textAlign: "center", marginVertical: 4, textShadowColor: "#000", textShadowRadius: 4 }}>
                  {s.text}
                </Text>
              ))
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
            {LANGS.map((l) => (
              <TouchableOpacity key={l} style={[styles.pill, lang === l && styles.pillOn]} onPress={() => { setLang(l); AsyncStorage.setItem("boom-caption-lang", l).catch(() => {}); }}>
                <Text style={[styles.pillT, lang === l && { color: "#fff" }]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TextInput
            style={styles.input}
            placeholder="Colle ton texte ou décris ta vidéo…"
            placeholderTextColor={colors.muted}
            value={text}
            onChangeText={setText}
            multiline
          />
          <View style={styles.row}>
            {STYLES.map((s) => (
              <TouchableOpacity key={s.id} style={[styles.pill, style === s.id && styles.pillOn]} onPress={() => setStyle(s.id)}>
                <Text style={[styles.pillT, style === s.id && { color: "#fff" }]}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.row}>
            {SIZES.map((s) => (
              <TouchableOpacity key={s} style={[styles.pill, size === s && styles.pillOn]} onPress={() => setSize(s)}>
                <Text style={[styles.pillT, size === s && { color: "#fff" }]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.btn} onPress={build}><Text style={styles.btnT}>Créer les sous-titres</Text></TouchableOpacity>
          {subs.map((s, i) => (
            <View key={i} style={styles.line}>
              <Text style={styles.time}>{s.time}</Text>
              <Text style={styles.lineT}>{s.text}</Text>
            </View>
          ))}
        </ScrollView>
        <TouchableOpacity style={styles.apply} onPress={apply}><Text style={styles.btnT}>Appliquer</Text></TouchableOpacity>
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
  phone: { height: 200, backgroundColor: "#111", borderRadius: 16, marginTop: 12, alignItems: "center", justifyContent: "center", padding: 16, borderWidth: 1, borderColor: colors.border },
  input: { backgroundColor: colors.card, borderRadius: 12, padding: 14, color: colors.text, minHeight: 90, textAlignVertical: "top", marginTop: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  pill: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border, marginRight: 6 },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillT: { color: colors.muted, fontWeight: "600" },
  btn: { backgroundColor: colors.primary, borderRadius: 14, padding: 14, alignItems: "center", marginTop: 14 },
  btnT: { color: "#fff", fontWeight: "800" },
  line: { flexDirection: "row", gap: 10, marginTop: 8, padding: 10, backgroundColor: colors.card, borderRadius: 10 },
  time: { color: colors.primary, fontWeight: "700", width: 48 },
  lineT: { color: colors.text, flex: 1 },
  apply: { margin: 16, backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: "center" },
});
