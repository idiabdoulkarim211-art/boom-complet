import React, { useEffect, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator, Image, Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { fetchDay, fetchTeamNext } from "../../src/services/sports";
import { fetchNews } from "../../src/services/news";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const QUICK = [
  { label: "Hier", offset: -1 },
  { label: "Aujourd'hui", offset: 0 },
  { label: "Demain", offset: 1 },
];
const SHORTCUTS = [
  ["News", "/sport-extra/news"],
  ["1X2", "/sport-extra/predict"],
  ["Favorite", "/sport-extra/favorite"],
  ["Buteurs", "/sport-extra/scorers"],
  ["Passeurs", "/sport-extra/assists"],
  ["Classement", "/sport-extra/table"],
  ["Compos", "/sport-extra/lineups"],
];

function niameyToday() {
  const n = new Date(Date.now() + 3600000);
  return { y: n.getUTCFullYear(), m: n.getUTCMonth(), d: n.getUTCDate() };
}
function offsetToYMD(offset) {
  const t = niameyToday();
  const dt = new Date(Date.UTC(t.y, t.m, t.d + offset));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate() };
}
function ymdToOffset(y, m, d) {
  const t = niameyToday();
  return Math.round((Date.UTC(y, m, d) - Date.UTC(t.y, t.m, t.d)) / 86400000);
}
function formatDateFR(y, m, d) {
  const jours = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  const wd = jours[new Date(Date.UTC(y, m, d)).getUTCDay()];
  return `${wd} ${d} ${MOIS[m]} ${y}`;
}
function formatISODateFR(iso) {
  if (!iso) return "";
  const p = String(iso).slice(0, 10).split("-");
  if (p.length !== 3) return String(iso).slice(0, 16);
  return formatDateFR(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}
function monthIndex(y, m) { return y * 12 + m; }

function TeamLogo({ uri, name }) {
  if (uri && String(uri).startsWith("http")) {
    return <Image source={{ uri: String(uri) }} style={styles.logoImg} resizeMode="contain" />;
  }
  const initials = (name || "?").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <View style={styles.logoFallback}>
      <Text style={styles.logoFallbackT}>{initials || "?"}</Text>
    </View>
  );
}

export default function Sports() {
  const [day, setDay] = useState(0);
  const [tab, setTab] = useState("scores");
  const [matches, setMatches] = useState([]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [showCal, setShowCal] = useState(false);
  const [calCursor, setCalCursor] = useState(() => { const t = niameyToday(); return { y: t.y, m: t.m }; });
  const [nextData, setNextData] = useState({});
  const [openNext, setOpenNext] = useState({});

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
    }
  };

  useEffect(() => { setLoading(true); load(day); }, [day]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const toggleNext = async (m) => {
    const key = m.id;
    setOpenNext((prev) => ({ ...prev, [key]: !prev[key] }));
    if (nextData[key]) return;
    setNextData((prev) => ({ ...prev, [key]: { loading: true, home: [], away: [], error: null } }));
    const [h, a] = await Promise.allSettled([
      m.homeId ? fetchTeamNext(m.homeId) : Promise.resolve([]),
      m.awayId ? fetchTeamNext(m.awayId) : Promise.resolve([]),
    ]);
    const bothFailed = h.status === "rejected" && a.status === "rejected";
    setNextData((prev) => ({
      ...prev,
      [key]: {
        loading: false,
        home: h.status === "fulfilled" ? h.value : [],
        away: a.status === "fulfilled" ? a.value : [],
        error: bothFailed ? (h.reason?.code || "ERR") : null,
      },
    }));
  };

  const sel = offsetToYMD(day);
  const selectedLabel = formatDateFR(sel.y, sel.m, sel.d);
  const minBound = offsetToYMD(-90);
  const maxBound = offsetToYMD(180);
  const canPrev = monthIndex(calCursor.y, calCursor.m) > monthIndex(minBound.y, minBound.m);
  const canNext = monthIndex(calCursor.y, calCursor.m) < monthIndex(maxBound.y, maxBound.m);
  const moveMonth = (delta) => setCalCursor((prev) => {
    const dt = new Date(Date.UTC(prev.y, prev.m + delta, 1));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() };
  });
  const calFirstDay = (new Date(Date.UTC(calCursor.y, calCursor.m, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(calCursor.y, calCursor.m + 1, 0)).getUTCDate();
  const calCells = [
    ...Array(calFirstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const d = i + 1;
      return { y: calCursor.y, m: calCursor.m, d, offset: ymdToOffset(calCursor.y, calCursor.m, d) };
    }),
  ];

  const groups = [];
  matches.forEach((m) => {
    const key = `${m.league || "Matchs"}|${m.country || ""}`;
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g = { key, title: m.country ? `${m.league} · ${m.country}` : (m.league || "Matchs"), items: [] };
      groups.push(g);
    }
    g.items.push(m);
  });

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.head}>
        <Text style={styles.logo}>BOOM <Text style={{ color: "#fff" }}>SCORE</Text></Text>
        <Image source={require("../../assets/logo.png")} style={styles.logoImgTop} resizeMode="contain" />
      </View>

      <View style={styles.shortcuts}>
        {SHORTCUTS.map(([l, g]) => (
          <TouchableOpacity key={l} onPress={() => router.push(g)} style={styles.shortcut} accessibilityLabel={l}>
            <Text style={styles.shortcutT}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.days}>
        {QUICK.map((q) => (
          <TouchableOpacity key={q.label} style={[styles.day, day === q.offset && styles.dayOn]} onPress={() => setDay(q.offset)} accessibilityLabel={q.label}>
            <Text style={[styles.dayT, day === q.offset && styles.dayTOn]}>{q.label}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={[styles.day, showCal && styles.dayOn]} onPress={() => setShowCal(!showCal)} accessibilityLabel="Afficher le calendrier">
          <Text style={[styles.dayT, showCal && styles.dayTOn]}>📅 Calendrier</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.dateLabel}>{selectedLabel}</Text>

      {showCal && (
        <View style={styles.cal}>
          <View style={styles.calHead}>
            <TouchableOpacity disabled={!canPrev} onPress={() => moveMonth(-1)} style={[styles.calNav, !canPrev && styles.calNavOff]} accessibilityLabel="Mois précédent">
              <Text style={styles.calNavT}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.calTitle}>{MOIS[calCursor.m]} {calCursor.y}</Text>
            <TouchableOpacity disabled={!canNext} onPress={() => moveMonth(1)} style={[styles.calNav, !canNext && styles.calNavOff]} accessibilityLabel="Mois suivant">
              <Text style={styles.calNavT}>›</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.calWeek}>
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((w) => (
              <Text key={w} style={styles.calWeekT}>{w}</Text>
            ))}
          </View>
          <View style={styles.calGrid}>
            {calCells.map((cell, i) => cell === null ? (
              <View key={"b" + i} style={styles.calCell} />
            ) : (
              <TouchableOpacity
                key={i}
                disabled={cell.offset < -90 || cell.offset > 180}
                style={[styles.calCell, cell.offset === day && styles.calCellOn, cell.offset === 0 && styles.calCellToday]}
                onPress={() => { setDay(cell.offset); setShowCal(false); }}
                accessibilityLabel={formatDateFR(cell.y, cell.m, cell.d)}
              >
                <Text style={[styles.calDayT, cell.offset === day && styles.calDayTOn, (cell.offset < -90 || cell.offset > 180) && styles.calDayOff]}>{cell.d}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.meta}>Passé 90 jours · Avenir 180 jours</Text>
        </View>
      )}

      <View style={styles.tabs}>
        {["scores", "actus", "pronos"].map((t) => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabOn]} onPress={() => setTab(t)} accessibilityLabel={t === "scores" ? "Scores" : t === "actus" ? "Actualités" : "Pronostics"}>
            <Text style={[styles.tabT, tab === t && { color: "#fff" }]}>{t === "scores" ? "Scores" : t === "actus" ? "Actualités" : "Pronostics"}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#ff6a00" style={{ marginTop: 40 }} />
          <Text style={styles.meta}>Chargement des matchs…</Text>
        </View>
      ) : (
        <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ff6a00" />}>
          {tab === "actus" && (news.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.newsTitle}>Aucune actu pour le moment</Text>
              <Text style={styles.meta}>Tire vers le bas pour réessayer</Text>
            </View>
          ) : news.map((n, i) => (
            <TouchableOpacity key={n.id || i} style={styles.card} onPress={() => { if (n.url) Linking.openURL(n.url).catch(() => {}); }}>
              {!!n.image && <Image source={{ uri: n.image }} style={styles.newsImg} resizeMode="cover" />}
              <Text style={styles.newsTitle}>{n.title}</Text>
              <Text style={styles.meta}>{n.source} · {n.date}</Text>
            </TouchableOpacity>
          )))}

          {tab === "pronos" && (
            <View style={styles.card}>
              <Text style={styles.newsTitle}>Pronostics bientôt disponibles ici.</Text>
              <Text style={styles.meta}>Ils seront basés sur les vrais matchs.</Text>
            </View>
          )}

          {tab === "scores" && (matches.length === 0 ? (
            <View style={styles.card}>
              <Text style={styles.newsTitle}>{error ? "Impossible de charger les matchs" : `Aucun match le ${sel.d} ${MOIS[sel.m]}`}</Text>
              <Text style={styles.meta}>{error || "Tire vers le bas pour réessayer"}</Text>
            </View>
          ) : groups.map((g) => (
            <View key={g.key}>
              <Text style={styles.sectionT}>{g.title}</Text>
              {g.items.map((m) => (
                <TouchableOpacity key={m.id} style={styles.card} onPress={() => router.push(`/match/${m.id}`)} accessibilityLabel={`${m.home} contre ${m.away}`}>
                  <View style={styles.cardTop}>
                    <Text style={styles.league}>{m.league} · {m.country}</Text>
                    {m.status === "LIVE" ? (
                      <View style={styles.live}><Text style={styles.liveT}>● LIVE {m.time}</Text></View>
                    ) : (
                      <Text style={styles.timeT}>{m.time}</Text>
                    )}
                  </View>
                  <View style={styles.row}>
                    <TeamLogo uri={m.logoH || m.flagH} name={m.home} />
                    <Text style={styles.team}>{m.home}</Text>
                    <Text style={styles.score}>{m.hs != null ? m.hs : "-"}</Text>
                  </View>
                  <View style={styles.row}>
                    <TeamLogo uri={m.logoA || m.flagA} name={m.away} />
                    <Text style={styles.team}>{m.away}</Text>
                    <Text style={styles.score}>{m.as != null ? m.as : "-"}</Text>
                  </View>
                  <TouchableOpacity style={styles.nextBtn} onPress={() => toggleNext(m)} accessibilityLabel={`Prochains matchs de ${m.home} et ${m.away}`}>
                    <Text style={styles.nextBtnT}>{openNext[m.id] ? "Masquer les prochains matchs" : "📅 Prochains matchs (180 jours)"}</Text>
                  </TouchableOpacity>
                  {!!openNext[m.id] && (
                    <View style={styles.nextBox}>
                      {nextData[m.id]?.loading ? (
                        <Text style={styles.meta}>Chargement des prochains matchs…</Text>
                      ) : nextData[m.id]?.error ? (
                        <Text style={styles.meta}>Impossible de charger les prochains matchs</Text>
                      ) : (
                        <>
                          <Text style={styles.nextTitle}>{m.home}</Text>
                          {(nextData[m.id]?.home || []).slice(0, 3).map((x, i) => (
                            <Text key={"h" + i} style={styles.meta}>• {formatISODateFR(x.date)} : {x.home} vs {x.away} ({x.league})</Text>
                          ))}
                          {!(nextData[m.id]?.home || []).length && <Text style={styles.meta}>Aucun match à venir trouvé</Text>}
                          <Text style={styles.nextTitle}>{m.away}</Text>
                          {(nextData[m.id]?.away || []).slice(0, 3).map((x, i) => (
                            <Text key={"a" + i} style={styles.meta}>• {formatISODateFR(x.date)} : {x.home} vs {x.away} ({x.league})</Text>
                          ))}
                          {!(nextData[m.id]?.away || []).length && <Text style={styles.meta}>Aucun match à venir trouvé</Text>}
                        </>
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )))}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingTop: 12, marginBottom: 10 },
  logo: { color: "#ff6a00", fontSize: 22, fontWeight: "900" },
  logoImgTop: { width: 34, height: 34 },
  shortcuts: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, marginBottom: 10 },
  shortcut: { backgroundColor: "#1a1a1a", borderWidth: 1, borderColor: "#2a2a2a", borderRadius: 20, paddingVertical: 7, paddingHorizontal: 12 },
  shortcutT: { color: "#fff", fontSize: 13, fontWeight: "600" },
  days: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, marginBottom: 6 },
  day: { backgroundColor: "#151515", borderWidth: 1, borderColor: "#2a2a2a", borderRadius: 20, paddingVertical: 7, paddingHorizontal: 12 },
  dayOn: { backgroundColor: "#ff6a00", borderColor: "#ff6a00" },
  dayT: { color: "#ccc", fontSize: 13, fontWeight: "600" },
  dayTOn: { color: "#fff" },
  dateLabel: { color: "#ff6a00", fontSize: 13, fontWeight: "700", paddingHorizontal: 16, marginTop: 4, marginBottom: 8 },
  cal: { backgroundColor: "#111", borderWidth: 1, borderColor: "#262626", borderRadius: 16, marginHorizontal: 16, padding: 12, marginBottom: 12 },
  calHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  calNav: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#1e1e1e", alignItems: "center", justifyContent: "center" },
  calNavOff: { opacity: 0.35 },
  calNavT: { color: "#fff", fontSize: 22, fontWeight: "700", lineHeight: 24 },
  calTitle: { color: "#fff", fontSize: 16, fontWeight: "800" },
  calWeek: { flexDirection: "row", marginBottom: 6 },
  calWeekT: { flex: 1, textAlign: "center", color: "#888", fontSize: 12, fontWeight: "700" },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: { width: "14.28%", aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  calCellOn: { backgroundColor: "#ff6a00", borderRadius: 20 },
  calCellToday: { borderWidth: 1, borderColor: "#ff6a00", borderRadius: 20 },
  calDayT: { color: "#fff", fontSize: 14, fontWeight: "600" },
  calDayTOn: { color: "#fff", fontWeight: "900" },
  calDayOff: { color: "#555" },
  meta: { color: "#888", fontSize: 12, marginTop: 6 },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  tab: { flex: 1, backgroundColor: "#151515", borderWidth: 1, borderColor: "#2a2a2a", borderRadius: 12, paddingVertical: 10, alignItems: "center" },
  tabOn: { backgroundColor: "#ff6a00", borderColor: "#ff6a00" },
  tabT: { color: "#ccc", fontSize: 14, fontWeight: "700" },
  center: { alignItems: "center", paddingTop: 20 },
  card: { backgroundColor: "#141414", borderWidth: 1, borderColor: "#242424", borderRadius: 16, padding: 14, marginHorizontal: 16, marginBottom: 12 },
  newsTitle: { color: "#fff", fontSize: 16, fontWeight: "800", marginBottom: 4 },
  newsImg: { width: "100%", height: 170, borderRadius: 12, marginBottom: 10, backgroundColor: "#222" },
  sectionT: { color: "#ff6a00", fontSize: 15, fontWeight: "900", paddingHorizontal: 16, marginTop: 8, marginBottom: 10, textTransform: "uppercase" },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  league: { color: "#888", fontSize: 12, fontWeight: "700" },
  live: { backgroundColor: "#e53935", borderRadius: 8, paddingVertical: 3, paddingHorizontal: 8 },
  liveT: { color: "#fff", fontSize: 11, fontWeight: "900" },
  timeT: { color: "#ff6a00", fontSize: 13, fontWeight: "800" },
  row: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  team: { flex: 1, color: "#fff", fontSize: 15, fontWeight: "700", marginLeft: 10 },
  score: { color: "#fff", fontSize: 16, fontWeight: "900", minWidth: 24, textAlign: "right" },
  nextBtn: { marginTop: 6, backgroundColor: "#1e1e1e", borderWidth: 1, borderColor: "#ff6a00", borderRadius: 12, paddingVertical: 9, alignItems: "center" },
  nextBtnT: { color: "#ff6a00", fontSize: 13, fontWeight: "800" },
  nextBox: { marginTop: 10, backgroundColor: "#0f0f0f", borderRadius: 12, padding: 10 },
  nextTitle: { color: "#fff", fontSize: 13, fontWeight: "800", marginTop: 6, marginBottom: 4 },
  teamLogo: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#222" },
  flagImg: { width: 28, height: 28, borderRadius: 14 },
  logoPlaceholder: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#262626", alignItems: "center", justifyContent: "center" },
  logoPlaceholderT: { color: "#fff", fontSize: 11, fontWeight: "800" },
});
