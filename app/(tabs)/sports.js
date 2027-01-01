import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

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

  const load = useCallback(async (d = day) => {
    setError("");
    try {
      const { fetchDay } = require("../../src/services/sports");
      const m = await fetchDay(d);
      if (m && typeof m === "object" && "items" in m) {
        setMatches(m.items || []);
        if (m.error) setError(m.error);
      } else {
        setMatches([]);
      }
    } catch (_) {
      setMatches([]);
      setError("Impossible de charger les matchs");
    }
    if (tab === "news") {
      try {
        const { fetchNews } = require("../../src/services/news");
        const n = await fetchNews({ pageSize: 15, lang: "fr" });
        setNews(n?.items || []);
      } catch (_) {
        setNews([]);
      }
    }
    setLoading(false);
    setRefreshing(false);
  }, [day, tab]);

  useEffect(() => {
    setLoading(true);
    load(day);
  }, [day, load]);

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <Text style={styles.title}>BOOM SCORE</Text>
        <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }}>
          <Text style={{ fontSize: 18 }}>⚙️</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.days}>
        {DAYS.map((d) => (
          <TouchableOpacity
            key={d.id}
            style={[styles.day, day === d.id && styles.dayOn]}
            onPress={() => setDay(d.id)}
          >
            <Text style={[styles.dayT, day === d.id && { color: "#fff" }]}>{d.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.tabs}>
        <TouchableOpacity onPress={() => setTab("scores")} style={[styles.tab, tab === "scores" && styles.tabOn]}>
          <Text style={[styles.tabT, tab === "scores" && { color: "#fff" }]}>Scores</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => { setTab("news"); setLoading(true); }}
          style={[styles.tab, tab === "news" && styles.tabOn]}
        >
          <Text style={[styles.tabT, tab === "news" && { color: "#fff" }]}>Actualites</Text>
        </TouchableOpacity>
      </View>
      {loading ? (
        <ActivityIndicator color="#ff6a00" style={{ marginTop: 30 }} />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(day); }}
              tintColor="#ff6a00"
            />
          }
        >
          {!!error && tab === "scores" && (
            <Text style={styles.err}>{error}</Text>
          )}
          {tab === "scores" && matches.length === 0 && (
            <Text style={styles.empty}>Aucun match pour ce jour</Text>
          )}
          {tab === "scores" &&
            matches.map((m, i) => (
              <TouchableOpacity
                key={String(m.id || i)}
                style={styles.card}
                onPress={() => {
                  if (m.id) {
                    try { router.push(`/match/${m.id}`); } catch (_) {}
                  }
                }}
              >
                <Text style={styles.league}>{m.league || ""}</Text>
                <Text style={styles.score}>
                  {m.home || "?"} {m.hs ?? "-"} - {m.as ?? "-"} {m.away || "?"}
                </Text>
                <Text style={styles.meta}>{m.status || ""}</Text>
              </TouchableOpacity>
            ))}
          {tab === "news" && news.length === 0 && (
            <Text style={styles.empty}>Aucune actualite</Text>
          )}
          {tab === "news" &&
            news.map((n, i) => (
              <View key={String(n.id || i)} style={styles.card}>
                <Text style={styles.score} numberOfLines={3}>{n.title}</Text>
                <Text style={styles.meta}>{n.source || ""}</Text>
              </View>
            ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  title: { color: "#ff6a00", fontWeight: "900", fontSize: 20 },
  days: { flexDirection: "row", paddingHorizontal: 12, marginTop: 12 },
  day: { flex: 1, padding: 10, backgroundColor: "#141414", borderRadius: 10, marginHorizontal: 4, alignItems: "center" },
  dayOn: { backgroundColor: "#ff6a00" },
  dayT: { color: "#888", fontWeight: "700", fontSize: 11 },
  tabs: { flexDirection: "row", margin: 12 },
  tab: { flex: 1, padding: 12, backgroundColor: "#141414", borderRadius: 10, marginHorizontal: 4, alignItems: "center" },
  tabOn: { backgroundColor: "#ff6a00" },
  tabT: { color: "#888", fontWeight: "700" },
  card: { backgroundColor: "#141414", borderRadius: 12, padding: 14, marginBottom: 10 },
  league: { color: "#a3a3a3", fontSize: 12 },
  score: { color: "#fff", fontWeight: "700", marginTop: 4 },
  meta: { color: "#666", fontSize: 11, marginTop: 4 },
  empty: { color: "#666", textAlign: "center", marginTop: 40 },
  err: { color: "#ff3b30", textAlign: "center", marginBottom: 12 },
});
