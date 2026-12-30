import React, { useEffect, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { fetchDay } from "../../src/services/sports";
import { fetchNews } from "../../src/services/news";

const DAYS = [
  { id: "yesterday", label: "HIER" },
  { id: "today", label: "AUJOURD'HUI" },
  { id: "tomorrow", label: "DEMAIN" },
];

export default function Sports() {
  const [day, setDay] = useState("today");
  const [tab, setTab] = useState("scores");
  const [matches, setMatches] = useState([]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = async (d = day) => {
    setError("");
    try {
      const m = await fetchDay(d);
      if (m && typeof m === "object" && "items" in m) {
        setMatches(m.items || []);
        if (m.error) setError(m.error);
      } else {
        setMatches(Array.isArray(m) ? m : []);
      }
    } catch (_) {
      setMatches([]);
      setError("Impossible de charger les matchs, vérifie ta connexion");
    }
    try {
      const n = await fetchNews({ pageSize: 15, lang: "fr" });
      if (n && typeof n === "object" && "items" in n) {
        setNews(n.items || []);
      } else {
        setNews(Array.isArray(n) ? n : []);
      }
    } catch (_) {
      // news fail séparée
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { setLoading(true); load(day); }, [day]);

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, marginBottom: 10 }}><Image source={require("../../assets/logo.png")} style={{ width: 28, height: 28 }} contentFit="contain" /><Text style={styles.logo}>SCORE</Text></View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: 12, marginBottom: 8 }}>
        {[
          ["News", "/sport-extra/news"],
          ["1X2", "/sport-extra/predict"],
          ["Favorite", "/sport-extra/favorite"],
          ["Buteurs", "/sport-extra/scorers"],
          ["Passeurs", "/sport-extra/assists"],
          ["Classement", "/sport-extra/table"],
          ["Compos", "/sport-extra/lineups"],
        ].map(([l, g]) => (
          <TouchableOpacity key={l} onPress={() => router.push(g)} style={{ backgroundColor: "#141414", borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 }}>
            <Text style={{ color: "#fff", fontSize: 11, fontWeight: "600" }}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.days}>
        {DAYS.map((d) => (
          <TouchableOpacity key={d.id} style={[styles.day, day === d.id && styles.dayOn]} onPress={() => setDay(d.id)}>
            <Text style={[styles.dayT, day === d.id && styles.dayTOn]}>{d.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.tabs}>
        {["scores", "actus", "pronos"].map((t) => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabOn]} onPress={() => setTab(t)}>
            <Text style={[styles.tabT, tab === t && { color: "#fff" }]}>
              {t === "scores" ? "Scores" : t === "actus" ? "Actualités" : "Pronostics"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color="#ff6a00" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#ff6a00" />}>
          {tab === "actus" && news.length === 0 && (
            <View style={styles.card}>
              <Text style={styles.newsTitle}>Aucune actu pour le moment</Text>
              <Text style={styles.meta}>Tire pour actualiser · API branchée</Text>
            </View>
          )}
          {tab === "actus" && news.map((n) => (
            <View key={n.id} style={styles.card}>
              <Text style={styles.newsTitle}>{n.title}</Text>
              <Text style={styles.meta}>{(n.source || "News")} · {(n.date || "").slice(0, 16)}</Text>
            </View>
          ))}
          {tab === "pronos" && (
            <View style={styles.card}>
              <Text style={styles.newsTitle}>Pronostics</Text>
              <Text style={styles.meta}>Pronostics pas encore branchés — analyse IA bientôt</Text>
            </View>
          )}
          {tab === "scores" && matches.length === 0 && (
            <View style={styles.card}>
              <Text style={styles.newsTitle}>Aucun match aujourd'hui</Text>
              <Text style={styles.meta}>Tire pour actualiser · Football API active</Text>
            </View>
          )}
          {tab === "scores" && matches.map((m) => (
            <TouchableOpacity key={m.id} style={styles.card} onPress={() => router.push(`/match/${m.id}`)}>
              <View style={styles.cardTop}>
                <Text style={styles.league}>{m.league} · {m.country}</Text>
                {m.status === "LIVE" ? (
                  <View style={styles.live}><Text style={styles.liveT}>LIVE {m.time}</Text></View>
                ) : (
                  <Text style={styles.meta}>{m.time}</Text>
                )}
              </View>
              <View style={styles.row}>
                <Text style={styles.team}>{m.logoH || m.flagH || ""} {m.home}</Text>
                <Text style={styles.score}>{m.hs != null ? m.hs : "-"}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.team}>{m.logoA || m.flagA || ""} {m.away}</Text>
                <Text style={styles.score}>{m.as != null ? m.as : "-"}</Text>
              </View>
            </TouchableOpacity>
          ))}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
</SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  logo: { color: "#ff6a00", fontSize: 22, fontWeight: "900" },
  days: { flexDirection: "row", paddingHorizontal: 12, gap: 6, marginBottom: 8 },
  day: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: "#141414" },
  dayOn: { backgroundColor: "#ff6a00" },
  dayT: { color: "#a3a3a3", fontWeight: "700", fontSize: 12 },
  dayTOn: { color: "#fff" },
  tabs: { flexDirection: "row", paddingHorizontal: 12, marginBottom: 8, gap: 6 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  tabOn: { backgroundColor: "#262626" },
  tabT: { color: "#a3a3a3", fontWeight: "600", fontSize: 13 },
  card: { backgroundColor: "#141414", marginHorizontal: 12, marginBottom: 10, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "#2a2a2a" },
  cardTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  league: { color: "#a3a3a3", fontSize: 12 },
  live: { backgroundColor: "#ef4444", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  liveT: { color: "#fff", fontSize: 11, fontWeight: "800" },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  team: { color: "#fff", fontSize: 15, fontWeight: "600", flex: 1 },
  score: { color: "#fff", fontSize: 18, fontWeight: "900", width: 36, textAlign: "right" },
  newsTitle: { color: "#fff", fontWeight: "700", fontSize: 15 },
  meta: { color: "#a3a3a3", fontSize: 12, marginTop: 6 },
  pronoRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  pronoBox: { flex: 1, backgroundColor: "#1a1a1a", borderRadius: 10, padding: 12, alignItems: "center", borderWidth: 1, borderColor: "#ff6a00" },
  pronoN: { color: "#fff", fontWeight: "800", fontSize: 18 },
  pronoP: { color: "#ff6a00", marginTop: 4, fontWeight: "700" },
});
