import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, Switch, TouchableOpacity, StyleSheet, ScrollView, Alert,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { colors } from "../../src/theme/colors";

const KEY_LOW = "boom-low-mode";
const KEY_WIFI = "boom-wifi-only";
const KEY_QUALITY = "boom-dl-quality";
const KEY_DOWNLOADS = "boom-downloads";

export default function Offline() {
  const [low, setLow] = useState(false);
  const [wifiOnly, setWifiOnly] = useState(true);
  const [quality, setQuality] = useState("360");
  const [downloads, setDownloads] = useState([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const [a, b, c, d] = await Promise.all([
        AsyncStorage.getItem(KEY_LOW),
        AsyncStorage.getItem(KEY_WIFI),
        AsyncStorage.getItem(KEY_QUALITY),
        AsyncStorage.getItem(KEY_DOWNLOADS),
      ]);
      if (a != null) setLow(a === "true");
      if (b != null) setWifiOnly(b === "true");
      if (c) setQuality(c);
      if (d) {
        try { setDownloads(JSON.parse(d) || []); } catch (_) { setDownloads([]); }
      }
    } catch (_) {}
    setReady(true);
  }, []);

  useEffect(() => { load(); }, [load]);

  const saveLow = async (v) => {
    setLow(v);
    await AsyncStorage.setItem(KEY_LOW, v ? "true" : "false");
  };
  const saveWifi = async (v) => {
    setWifiOnly(v);
    await AsyncStorage.setItem(KEY_WIFI, v ? "true" : "false");
  };
  const saveQuality = async (q) => {
    setQuality(q);
    await AsyncStorage.setItem(KEY_QUALITY, q);
  };

  const removeOne = async (id) => {
    const next = downloads.filter((x) => x.id !== id);
    setDownloads(next);
    await AsyncStorage.setItem(KEY_DOWNLOADS, JSON.stringify(next));
  };

  const clearAll = () => {
    Alert.alert("Tout supprimer", "Supprimer toutes les vidéos téléchargées de cet appareil ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: async () => {
          setDownloads([]);
          await AsyncStorage.setItem(KEY_DOWNLOADS, "[]");
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
        <Text style={styles.title}>Hors ligne</Text>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.t}>Mode faible connexion</Text>
              <Text style={styles.s}>Économise tes données, vidéos en 360p. Utile quand le réseau est lent à Zinder, Niamey ou Maradi.</Text>
            </View>
            <Switch value={low} onValueChange={saveLow} trackColor={{ true: colors.primary, false: "#333" }} thumbColor="#fff" />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.t}>Téléchargements Wi-Fi seulement</Text>
              <Text style={styles.s}>Évite les grosses factures de données. Tes téléchargements partiront quand tu seras en Wi-Fi.</Text>
            </View>
            <Switch value={wifiOnly} onValueChange={saveWifi} trackColor={{ true: colors.primary, false: "#333" }} thumbColor="#fff" />
          </View>
        </View>

        <Text style={styles.label}>Qualité de téléchargement</Text>
        <View style={styles.pills}>
          {[
            { id: "240", label: "Éco 240p" },
            { id: "360", label: "Normal 360p" },
            { id: "720", label: "Haute 720p" },
          ].map((q) => (
            <TouchableOpacity
              key={q.id}
              style={[styles.pill, quality === q.id && styles.pillOn]}
              onPress={() => saveQuality(q.id)}
            >
              <Text style={[styles.pillT, quality === q.id && { color: "#fff" }]}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.hint}>240p prend peu de place. 720p est plus beau mais prend beaucoup plus de données.</Text>

        <Text style={styles.label}>Mes vidéos téléchargées</Text>
        {!ready ? null : downloads.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 36, marginBottom: 8 }}>↓</Text>
            <Text style={styles.emptyT}>Aucune vidéo téléchargée</Text>
            <Text style={styles.s}>Quand tu téléchargeras une vidéo en Wi-Fi, tu pourras la regarder ici sans connexion.</Text>
            <TouchableOpacity style={styles.btn} onPress={() => { try { router.push("/(tabs)/index"); } catch (_) {} }}>
              <Text style={styles.btnT}>Découvrir des vidéos</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {downloads.map((d) => (
              <View key={d.id} style={styles.dlRow}>
                <View style={styles.thumb}>
                  {d.thumb ? (
                    <Image source={{ uri: d.thumb }} style={{ width: 56, height: 72, borderRadius: 8 }} contentFit="cover" />
                  ) : (
                    <Text style={{ color: colors.muted }}>▶</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.dlTitle} numberOfLines={1}>{d.title || "Vidéo"}</Text>
                  <Text style={styles.s}>{d.size || ""}{d.date ? ` · ${d.date}` : ""}</Text>
                </View>
                <TouchableOpacity onPress={() => removeOne(d.id)}>
                  <Text style={{ color: colors.danger, fontSize: 18 }}>🗑</Text>
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity onPress={clearAll} style={{ marginTop: 12, alignItems: "center" }}>
              <Text style={{ color: colors.danger, fontWeight: "700" }}>Tout supprimer</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10, marginBottom: 8 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, color: colors.text, fontWeight: "900", fontSize: 18, textAlign: "center" },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  card: { marginHorizontal: 14, marginBottom: 10, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14 },
  row: { flexDirection: "row", alignItems: "center" },
  t: { color: colors.text, fontWeight: "700", fontSize: 15 },
  s: { color: colors.muted, fontSize: 12, marginTop: 4, lineHeight: 17 },
  label: { color: colors.text, fontWeight: "800", marginHorizontal: 16, marginTop: 12, marginBottom: 8 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginHorizontal: 14 },
  pill: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillT: { color: colors.muted, fontWeight: "600" },
  hint: { color: colors.muted, fontSize: 11, marginHorizontal: 16, marginTop: 6 },
  empty: { alignItems: "center", padding: 24 },
  emptyT: { color: colors.text, fontWeight: "800", marginBottom: 6 },
  btn: { marginTop: 14, backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12 },
  btnT: { color: "#fff", fontWeight: "800" },
  dlRow: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 14, marginBottom: 10, backgroundColor: colors.card, borderRadius: 12, padding: 10 },
  thumb: { width: 56, height: 72, borderRadius: 8, backgroundColor: colors.card2, alignItems: "center", justifyContent: "center" },
  dlTitle: { color: colors.text, fontWeight: "700" },
});
