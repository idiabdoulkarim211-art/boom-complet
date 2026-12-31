import { useEffect, useRef, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { fetchDay } from "../src/services/sports";

const LIVE_SET = ["1H", "2H", "HT", "ET", "P", "LIVE", "BT"];

function todayStr(offset) {
  const d = new Date();
  d.setDate(d.getDate() + (offset || 0));
  return d.toISOString().slice(0, 10);
}

function statusLabel(s) {
  if (s === "HT") return "Mi-temps";
  if (s === "FT" || s === "AET" || s === "PEN") return "Terminé";
  if (s === "NS") return "Pas encore commencé";
  if (LIVE_SET.includes(s)) return "EN DIRECT";
  return s || "";
}

function eventLine(e) {
  const min = (e.time && e.time.elapsed != null) ? e.time.elapsed : (e.minute != null ? e.minute : "");
  const extra = e.time && e.time.extra ? "+" + e.time.extra : "";
  const team = (e.team && e.team.name) || e.teamName || "";
  const player = (e.player && e.player.name) || e.playerName || "";
  const type = String(e.type || "").toLowerCase();
  const detail = e.detail || "";
  let txt = "";
  if (type.includes("goal")) txt = "BUT ! " + player + (team ? " (" + team + ")" : "");
  else if (type.includes("card")) txt = detail + " : " + player + (team ? " (" + team + ")" : "");
  else if (type.includes("subst")) txt = "Changement : " + player + (team ? " (" + team + ")" : "");
  else txt = (detail || type) + (player ? " : " + player : "") + (team ? " (" + team + ")" : "");
  const assist = e.assist && e.assist.name ? " (passe : " + e.assist.name + ")" : "";
  return { min: min + "" + extra, text: txt + assist };
}

function eventKey(e) {
  const p = (e.player && e.player.name) || e.playerName || "";
  const t = (e.team && e.team.name) || e.teamName || "";
  const m = (e.time && e.time.elapsed != null) ? e.time.elapsed : (e.minute || "");
  return m + "|" + e.type + "|" + e.detail + "|" + p + "|" + t;
}
// PART2

export default function BasicLive() {
  const params = useLocalSearchParams();
  const matchId = String(params.id || "");
  const home0 = String(params.home || "Equipe 1");
  const away0 = String(params.away || "Equipe 2");
  const league0 = String(params.league || "");
  const [match, setMatch] = useState(null);
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState("");
  const seenRef = useRef({});
  const scoreRef = useRef("");
  const timeRef = useRef("");
  const offsetRef = useRef(0);
  const triedRef = useRef(false);

  const applyMatch = useCallback((m) => {
    setMatch(m);
    const lines = [];
    const evs = (m.events || []).slice().sort((a, b) => {
      const am = (a.time && a.time.elapsed) || a.minute || 0;
      const bm = (b.time && b.time.elapsed) || b.minute || 0;
      return am - bm;
    });
    evs.forEach((e) => {
      const k = eventKey(e);
      if (!seenRef.current[k]) {
        seenRef.current[k] = true;
        const l = eventLine(e);
        lines.push({ key: k, min: l.min, text: l.text });
      }
    });
    const scoreStr = (m.hs == null ? 0 : m.hs) + "-" + (m.as == null ? 0 : m.as);
    const extra = [];
    if (scoreRef.current && scoreRef.current !== scoreStr) {
      extra.push({ key: "s" + Date.now(), min: "", text: "Score : " + m.home + " " + scoreStr + " " + m.away });
    }
    const tNow = m.time || m.minute || "";
    if (LIVE_SET.includes(m.status) && tNow && timeRef.current && timeRef.current !== String(tNow)) {
      extra.push({ key: "t" + Date.now(), min: String(tNow), text: m.home + " " + scoreStr + " " + m.away });
    }
    scoreRef.current = scoreStr;
    if (tNow) timeRef.current = String(tNow);
    const fresh = extra.concat(lines.slice().reverse());
    if (fresh.length) setFeed((prev) => fresh.concat(prev));
    setError("");
    setUpdated(new Date().toLocaleTimeString("fr-FR"));
  }, []);

  const poll = useCallback(async () => {
    try {
      let r = await fetchDay(todayStr(offsetRef.current));
      let list = Array.isArray(r) ? r : ((r && r.items) || []);
      let found = list.find((x) => String(x.id) === matchId);
      if (!found && !triedRef.current) {
        triedRef.current = true;
        offsetRef.current = -1;
        r = await fetchDay(todayStr(-1));
        list = Array.isArray(r) ? r : ((r && r.items) || []);
        found = list.find((x) => String(x.id) === matchId);
        if (!found) offsetRef.current = 0;
      }
      if (!found) setError("Match introuvable. Touche Actualiser.");
      else applyMatch(found);
    } catch (e) { setError("Pas de connexion. Nouvel essai automatique..."); }
    setLoading(false);
  }, [matchId, applyMatch]);

  useEffect(() => { poll(); }, [poll]);
  useEffect(() => {
    const t = setInterval(poll, 10000);
    return () => clearInterval(t);
  }, [poll]);
// PART3
  const home = (match && match.home) || home0;
  const away = (match && match.away) || away0;
  const league = (match && match.league) || league0;
  const hs = match && match.hs != null ? match.hs : 0;
  const as = match && match.as != null ? match.as : 0;
  const st = match ? statusLabel(match.status) : "Chargement...";
  const isLive = match && LIVE_SET.includes(match.status);

  return (
    <ScrollView contentContainerStyle={s.container}>
      {!!league && <Text style={s.league}>{league}</Text>}
      <Text style={s.teams}>{home} — {away}</Text>
      <Text style={s.score}>{hs} - {as}</Text>
      <Text style={isLive ? s.live : s.status}>{st}</Text>
      {!!updated && <Text style={s.upd}>Actualisé à {updated} (toutes les 10 sec)</Text>}
      <TouchableOpacity style={s.button} onPress={poll}><Text style={s.buttonText}>Actualiser maintenant</Text></TouchableOpacity>
      {loading && <ActivityIndicator size="large" color="#FF7A00" style={s.loader} />}
      {!!error && <Text style={s.error}>{error}</Text>}
      <Text style={s.feedTitle}>Commentaire en direct</Text>
      {!loading && feed.length === 0 && <Text style={s.empty}>Rien pour le moment. Les buts, cartons et changements s'afficheront ici en texte.</Text>}
      {feed.map((l) => (
        <View key={l.key} style={s.line}>
          {!!l.min && <Text style={s.min}>{l.min}'</Text>}
          <Text style={s.txt}>{l.text}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: "#fff" },
  league: { fontSize: 18, color: "#FF7A00", fontWeight: "bold" },
  teams: { fontSize: 26, fontWeight: "bold", color: "#111", marginTop: 8, lineHeight: 34 },
  score: { fontSize: 52, fontWeight: "bold", color: "#111", marginTop: 10 },
  live: { fontSize: 22, fontWeight: "bold", color: "#c00", marginTop: 6 },
  status: { fontSize: 20, fontWeight: "bold", color: "#555", marginTop: 6 },
  upd: { fontSize: 16, color: "#777", marginTop: 6 },
  button: { backgroundColor: "#FF7A00", borderRadius: 12, paddingVertical: 16, alignItems: "center", marginTop: 16, marginBottom: 16 },
  buttonText: { color: "#fff", fontSize: 21, fontWeight: "bold" },
  loader: { marginTop: 20 },
  error: { color: "#c00", fontSize: 19, fontWeight: "bold", marginBottom: 12 },
  feedTitle: { fontSize: 24, fontWeight: "bold", color: "#111", marginTop: 8, marginBottom: 12 },
  empty: { fontSize: 19, color: "#333", lineHeight: 27 },
  line: { flexDirection: "row", borderWidth: 2, borderColor: "#ddd", borderRadius: 12, padding: 14, marginBottom: 10, backgroundColor: "#fff" },
  min: { fontSize: 20, fontWeight: "bold", color: "#FF7A00", marginRight: 12, minWidth: 44 },
  txt: { flex: 1, fontSize: 20, color: "#111", lineHeight: 28 }
});
