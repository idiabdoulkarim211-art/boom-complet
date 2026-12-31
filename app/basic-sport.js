import { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Linking } from "react-native";
import { useRouter } from "expo-router";
import { fetchDay } from "../src/services/sports";
import { fetchNews } from "../src/services/news";

const LIVE_SET = ["1H", "2H", "HT", "ET", "P", "LIVE", "BT"];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function statusLabel(s) {
  if (s === "HT") return "Mi-temps";
  if (s === "FT" || s === "AET" || s === "PEN") return "Terminé";
  if (s === "NS") return "À venir";
  if (LIVE_SET.includes(s)) return "EN DIRECT";
  return s || "";
}

export default function BasicSport() {
  const router = useRouter();
  const [matches, setMatches] = useState([]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetchDay(todayStr());
      const list = Array.isArray(r) ? r : ((r && r.items) || []);
      setMatches(list);
      if (r && r.error && !list.length) setError("Pas de connexion. Touche Actualiser.");
    } catch (e) { setError("Pas de connexion. Touche Actualiser."); }
    try {
      const n = await fetchNews({ pageSize: 15, lang: "fr" });
      const nlist = Array.isArray(n) ? n : ((n && n.items) || []);
      setNews(nlist);
    } catch (e) {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
// PART2
  const live = matches.filter((m) => LIVE_SET.includes(m.status));
  const others = matches.filter((m) => !LIVE_SET.includes(m.status));

  function matchCard(m) {
    const isLive = LIVE_SET.includes(m.status);
    const played = m.status !== "NS";
    return (
      <View key={String(m.id)} style={s.card}>
        <Text style={s.league}>{m.league || "Match"} · <Text style={isLive ? s.liveTxt : s.statusTxt}>{statusLabel(m.status)}</Text></Text>
        <Text style={s.teams}>{m.home} — {m.away}</Text>
        {played && <Text style={s.score}>{m.hs == null ? 0 : m.hs} - {m.as == null ? 0 : m.as}</Text>}
        <TouchableOpacity style={s.liveBtn} onPress={() => router.push({ pathname: "/basic-live", params: { id: String(m.id), home: String(m.home || ""), away: String(m.away || ""), league: String(m.league || "") } })}>
          <Text style={s.liveBtnTxt}>{isLive ? "Commentaire en direct" : "Voir les événements"}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.title}>Sport Basic</Text>
      <Text style={s.sub}>Texte seulement. Le commentaire en direct s'actualise tout seul.</Text>
      <TouchableOpacity style={s.button} onPress={load} disabled={loading}>
        <Text style={s.buttonText}>{loading ? "Chargement..." : "Actualiser"}</Text>
      </TouchableOpacity>
      {loading && <ActivityIndicator size="large" color="#FF7A00" style={s.loader} />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!loading && live.length > 0 && <Text style={s.section}>EN DIRECT</Text>}
      {live.map(matchCard)}
      {!loading && others.length > 0 && <Text style={s.section}>Matchs du jour</Text>}
      {others.map(matchCard)}
      {!loading && matches.length === 0 && !error && <Text style={s.empty}>Aucun match aujourd'hui.</Text>}
      <Text style={s.section}>Actus Guardian</Text>
      {news.length === 0 && <Text style={s.empty}>Actus en chargement ou pas de connexion.</Text>}
      {news.map((n, i) => (
        <TouchableOpacity key={String(n.id || i)} style={s.newsCard} onPress={() => { if (n.url) Linking.openURL(n.url); }}>
          <Text style={s.newsTitle}>{n.title || "Actu"}</Text>
          {!!n.source && <Text style={s.newsSrc}>{n.source}</Text>}
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 34, fontWeight: "bold", color: "#111" },
  sub: { fontSize: 18, color: "#555", marginTop: 6, marginBottom: 16 },
  button: { backgroundColor: "#FF7A00", borderRadius: 12, paddingVertical: 16, alignItems: "center", marginBottom: 16 },
  buttonText: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  loader: { marginTop: 24 },
  error: { color: "#c00", fontSize: 19, fontWeight: "bold", marginTop: 12 },
  empty: { fontSize: 20, color: "#333", marginTop: 12, marginBottom: 16 },
  section: { fontSize: 24, fontWeight: "bold", color: "#FF7A00", marginTop: 18, marginBottom: 12 },
  card: { borderWidth: 2, borderColor: "#ddd", borderRadius: 12, padding: 16, marginBottom: 14, backgroundColor: "#fff" },
  league: { fontSize: 17, color: "#555", fontWeight: "bold" },
  liveTxt: { color: "#c00" },
  statusTxt: { color: "#555" },
  teams: { fontSize: 23, fontWeight: "bold", color: "#111", marginTop: 8, lineHeight: 31 },
  score: { fontSize: 34, fontWeight: "bold", color: "#111", marginTop: 8 },
  liveBtn: { backgroundColor: "#FF7A00", borderRadius: 12, paddingVertical: 15, alignItems: "center", marginTop: 14 },
  liveBtnTxt: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  newsCard: { borderWidth: 2, borderColor: "#ddd", borderRadius: 12, padding: 16, marginBottom: 12, backgroundColor: "#fff" },
  newsTitle: { fontSize: 20, color: "#111", lineHeight: 28, fontWeight: "bold" },
  newsSrc: { fontSize: 16, color: "#777", marginTop: 8 }
});
