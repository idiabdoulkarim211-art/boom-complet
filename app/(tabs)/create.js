import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Image } from "expo-image";

const ACTIONS = [
  { id: "video", icon: "🎬", title: "Vidéo", sub: "Filmer ou importer", go: "/create-tools/camera-real" },
  { id: "photo", icon: "📷", title: "Photo", sub: "Galerie / caméra", go: "/create-tools/camera-real" },
  { id: "carousel", icon: "🖼️", title: "Carousel", sub: "Plusieurs photos", go: "/create-tools/carousel" },
  { id: "story", icon: "⭕", title: "Story", sub: "24 heures", go: "/stories" },
  { id: "live", icon: "🔴", title: "Live", sub: "En direct", go: "/live" },
  { id: "duet", icon: "👯", title: "Duet", sub: "Côté à côté", go: "/create-tools/duet" },
  { id: "stitch", icon: "✂️", title: "Stitch", sub: "Répondre à une vidéo", go: "/create-tools/stitch" },
  { id: "music", icon: "🎵", title: "Musique", sub: "Sons trending", go: "/create-tools/music" },
];

export default function Create() {
  const go = (path, title) => {
    try {
      router.push(path);
    } catch (_) {
      Alert.alert("BOOM", title + " : bientôt disponible");
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <Image source={require("../../assets/logo.png")} style={styles.logoImg} contentFit="contain" />
        <Text style={styles.logo}>BOOM</Text>
      </View>
      <Text style={styles.title}>Créer</Text>
      <Text style={styles.sub}>Caméra · effets · musique · Live · Duet</Text>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        <View style={styles.grid}>
          {ACTIONS.map((a) => (
            <TouchableOpacity
              key={a.id}
              style={styles.card}
              onPress={() => go(a.go, a.title)}
              accessibilityLabel={a.title}
            >
              <Text style={styles.icon}>{a.icon}</Text>
              <Text style={styles.ct}>{a.title}</Text>
              <Text style={styles.cs}>{a.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={styles.btn} onPress={() => go("/social/drafts", "Brouillons")} accessibilityLabel="Mes brouillons">
          <Text style={styles.btnT}>Mes brouillons</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 8 },
  logoImg: { width: 28, height: 28 },
  logo: { color: "#ff6a00", fontWeight: "900", fontSize: 14 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", paddingHorizontal: 16 },
  sub: { color: "#a3a3a3", paddingHorizontal: 16, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "space-between" },
  card: { width: "48%", backgroundColor: "#141414", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#2a2a2a" },
  icon: { fontSize: 28, marginBottom: 6 },
  ct: { color: "#fff", fontWeight: "800", fontSize: 16 },
  cs: { color: "#a3a3a3", fontSize: 12, marginTop: 2 },
  btn: { marginTop: 20, backgroundColor: "#262626", borderRadius: 12, padding: 14, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "700" },
});
