import React, { useMemo, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, Alert, Share,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors } from "../../src/theme/colors";

const STYLES = ["Afro", "Rap Niger", "Zouglou", "Amapiano"];
const SONGS = {
  Afro: [
    { id: "1", title: "Niamey Nights", artist: "DJ Sahel", dur: "3:12", hot: true },
    { id: "2", title: "Sahara Groove", artist: "Mena Beats", dur: "2:48" },
    { id: "3", title: "Desert Fire", artist: "AfroWave", dur: "3:30" },
  ],
  "Rap Niger": [
    { id: "4", title: "Gidanmu", artist: "Kaïdan", dur: "2:55", hot: true },
    { id: "5", title: "Rue 15", artist: "Black Niamey", dur: "3:05" },
    { id: "6", title: "Wazobia Mix", artist: "Flow 227", dur: "2:40" },
  ],
  Zouglou: [
    { id: "7", title: "Coupé Décalé Vibes", artist: "Abidjan Live", dur: "3:20", hot: true },
    { id: "8", title: "Fête Village", artist: "Zouglou Boys", dur: "3:00" },
  ],
  Amapiano: [
    { id: "9", title: "Piano Sahel", artist: "Log Drum NG", dur: "3:45", hot: true },
    { id: "10", title: "Sunset Keys", artist: "Amapiano Niamey", dur: "3:10" },
  ],
};

function tagsFor(style, theme) {
  const base = ["#Boom", "#Niger", "#Viral"];
  const map = {
    foot: ["#Foot", "#Mena", "#CAN"],
    cuisine: ["#Cuisine", "#Recette", "#NigerFood"],
    fête: ["#Fête", "#Party", "#Village"],
    business: ["#Business", "#Entrepreneur", "#Afrique"],
  };
  const t = (theme || "").toLowerCase();
  let extra = [];
  for (const k of Object.keys(map)) {
    if (t.includes(k) || t.includes(k.replace("ê", "e"))) extra = map[k];
  }
  if (style === "Rap Niger") extra = [...extra, "#Rap", "#227"];
  if (style === "Amapiano") extra = [...extra, "#Amapiano"];
  if (style === "Zouglou") extra = [...extra, "#Zouglou"];
  if (style === "Afro") extra = [...extra, "#Afro"];
  return [...new Set([...base, ...extra])].slice(0, 8);
}

export default function MusicTags() {
  const [style, setStyle] = useState("Afro");
  const [q, setQ] = useState("");
  const [theme, setTheme] = useState("");
  const [sel, setSel] = useState(null);
  const [tags, setTags] = useState(tagsFor("Afro", ""));
  const [copied, setCopied] = useState(false);

  const list = useMemo(() => {
    const all = SONGS[style] || [];
    const nq = q.trim().toLowerCase();
    if (!nq) return all;
    return all.filter((s) => s.title.toLowerCase().includes(nq) || s.artist.toLowerCase().includes(nq));
  }, [style, q]);

  const regenTags = (st, th) => setTags(tagsFor(st, th));

  const useAll = async () => {
    const msg = [sel ? `${sel.title} — ${sel.artist}` : "", tags.join(" ")].filter(Boolean).join("\n");
    try { await Share.share({ message: msg }); } catch (_) {}
    try { router.back(); } catch (_) {}
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Musique + Hashtags</Text>
            <Text style={styles.sub}>Le son qui fait aimer ta vidéo</Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <View style={styles.row}>
            {STYLES.map((s) => (
              <TouchableOpacity key={s} style={[styles.pill, style === s && styles.pillOn]} onPress={() => { setStyle(s); regenTags(s, theme); setSel(null); }}>
                <Text style={[styles.pillT, style === s && { color: "#fff" }]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput style={styles.search} placeholder="Chercher un son…" placeholderTextColor={colors.muted} value={q} onChangeText={setQ} />
          {list.length === 0 ? (
            <Text style={styles.empty}>Aucun son trouvé, essaie un autre mot</Text>
          ) : list.map((s) => (
            <TouchableOpacity key={s.id} style={[styles.song, sel?.id === s.id && styles.songOn]} onPress={() => setSel(s)}>
              <View style={styles.play}><Text style={{ color: "#fff" }}>▶</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.songT}>{s.title} {s.hot && <Text style={{ color: colors.primary }}>Tendance</Text>}</Text>
                <Text style={styles.songA}>{s.artist} · {s.dur}</Text>
              </View>
            </TouchableOpacity>
          ))}
          <Text style={styles.label}>De quoi parle ta vidéo ?</Text>
          <TextInput style={styles.search} placeholder="foot, cuisine, fête, business…" placeholderTextColor={colors.muted} value={theme} onChangeText={(v) => { setTheme(v); regenTags(style, v); }} />
          <View style={styles.row}>
            {tags.map((t) => (
              <TouchableOpacity key={t} style={styles.tag} onPress={() => setTags(tags.filter((x) => x !== t))}>
                <Text style={styles.tagT}>{t} ×</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.copy} onPress={async () => { try { await Share.share({ message: tags.join(" ") }); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (_) {} }}>
            <Text style={styles.copyT}>{copied ? "Copié !" : "Copier tout"}</Text>
          </TouchableOpacity>
        </ScrollView>
        <TouchableOpacity style={styles.btn} onPress={useAll}><Text style={styles.btnT}>Utiliser ce son</Text></TouchableOpacity>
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
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  pill: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillT: { color: colors.muted, fontWeight: "600" },
  search: { backgroundColor: colors.card, borderRadius: 12, padding: 12, color: colors.text, marginTop: 12 },
  song: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, backgroundColor: colors.card, borderRadius: 12, marginTop: 8, borderWidth: 1, borderColor: colors.border },
  songOn: { borderColor: colors.primary, borderWidth: 2 },
  play: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  songT: { color: colors.text, fontWeight: "700" },
  songA: { color: colors.muted, fontSize: 12 },
  label: { color: colors.text, fontWeight: "700", marginTop: 16 },
  tag: { backgroundColor: colors.card2, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  tagT: { color: colors.primary, fontWeight: "600" },
  copy: { marginTop: 12, alignSelf: "flex-start" },
  copyT: { color: colors.primary, fontWeight: "700" },
  empty: { color: colors.muted, textAlign: "center", marginTop: 20 },
  btn: { margin: 16, backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "800" },
});
