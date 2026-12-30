import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Share, AppState,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { getMatchDetail } from "../../src/services/sports";
import { colors } from "../../src/theme/colors";

function eventIcon(type) {
  const t = String(type || "").toLowerCase();
  if (t.includes("yellow")) return "🟨";
  if (t.includes("red")) return "🟥";
  if (t.includes("subst") || t.includes("replace")) return "🔄";
  if (t.includes("pen")) return "⚽ PEN";
  if (t.includes("goal") || t.includes("but")) return "⚽";
  return "⚽";
}

export default function MatchDetail() {
  const { id } = useLocalSearchParams();
  const [tab, setTab] = useState("resume");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [m, setM] = useState(null);
  const [flash, setFlash] = useState(false);
  const lastScore = useRef({ hs: null, as: null });
  const timer = useRef(null);
  const mounted = useRef(true);

  const load = useCallback(async (silent = false) => {
    if (!id) {
      setError("Match introuvable");
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const res = await getMatchDetail(id);
      if (!mounted.current) return;
      if (res?.error || !res?.item) {
        setError(res?.error || "Match introuvable");
        setM(null);
      } else {
        const item = res.item;
        // flash score on goal change when live
        if (
          lastScore.current.hs != null &&
          (item.hs !== lastScore.current.hs || item.as !== lastScore.current.as)
        ) {
          setFlash(true);
          setTimeout(() => mounted.current && setFlash(false), 2000);
        }
        lastScore.current = { hs: item.hs, as: item.as };
        setM(item);
        setError("");
      }
    } catch (_) {
      if (mounted.current) setError("Impossible de charger le match, vérifie ta connexion");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
      if (timer.current) clearInterval(timer.current);
    };
  }, [load]);

  // live refresh every 30s
  useEffect(() => {
    if (!m || String(m.status || "").toUpperCase() !== "LIVE") return;
    timer.current = setInterval(() => load(true), 30000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") load(true);
    });
    return () => {
      if (timer.current) clearInterval(timer.current);
      sub?.remove?.();
    };
  }, [m?.status, load]);

  const share = async () => {
    if (!m) return;
    const msg = `${m.home} ${m.hs ?? "-"} - ${m.as ?? "-"} ${m.away}\n${m.league || ""}\nBoom SCORE`;
    try { await Share.share({ message: msg }); } catch (_) {}
  };

  if (loading && !m) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <View style={styles.top}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Text style={styles.title}>Match</Text>
          <View style={{ width: 28 }} />
        </View>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (error || !m) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <View style={styles.top}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Text style={styles.title}>Match</Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={styles.empty}>
          <Text style={{ fontSize: 48, marginBottom: 12 }}>⚽</Text>
          <Text style={styles.emptyT}>Match introuvable</Text>
          <Text style={styles.emptyS}>{error || "Il a peut-être été supprimé ou le lien est vieux"}</Text>
          <TouchableOpacity style={styles.btn} onPress={() => { try { router.replace("/(tabs)/sports"); } catch (_) { router.back(); } }}>
            <Text style={styles.btnT}>Voir les matchs</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { marginTop: 10, backgroundColor: colors.card }]} onPress={() => load()}>
            <Text style={[styles.btnT, { color: colors.primary }]}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusUp = String(m.status || "").toUpperCase();
  const isLive = statusUp === "LIVE" || statusUp === "1H" || statusUp === "2H" || statusUp === "HT";
  const isFinished = statusUp === "FT" || statusUp === "AET" || statusUp === "PEN";
  const events = Array.isArray(m.events) ? m.events : [];
  const h2h = Array.isArray(m.h2h) ? m.h2h : [];
  // stats: support array or object shapes from API
  let statsList = [];
  if (Array.isArray(m.stats)) {
    // API-Football style: [{team:{id}, statistics:[{type, value}]}]
    const home = m.stats[0]?.statistics || [];
    const away = m.stats[1]?.statistics || [];
    const labels = {};
    home.forEach((s) => { labels[s.type] = { label: s.type, l: s.value ?? 0, r: 0 }; });
    away.forEach((s) => {
      if (labels[s.type]) labels[s.type].r = s.value ?? 0;
      else labels[s.type] = { label: s.type, l: 0, r: s.value ?? 0 };
    });
    statsList = Object.values(labels);
  } else if (m.stats?.match) {
    statsList = m.stats.match;
  }

  const scoreText = isFinished || isLive || (m.hs != null && m.as != null)
    ? `${m.hs ?? 0} - ${m.as ?? 0}`
    : "vs";

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.top}>
        <TouchableOpacity onPress={() => { try { router.back(); } catch (_) { router.replace("/(tabs)/sports"); } }}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.title} numberOfLines={1}>{m.home} - {m.away}</Text>
          <Text style={styles.subTitle}>Statistiques</Text>
        </View>
        <TouchableOpacity onPress={share}><Text style={{ color: colors.primary, fontWeight: "700" }}>↗</Text></TouchableOpacity>
      </View>

      <Text style={styles.league}>{m.league || ""}</Text>
      {m.date ? (
        <Text style={styles.meta}>
          {new Date(m.date).toLocaleString("fr-FR", { timeZone: "Africa/Niamey", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
        </Text>
      ) : null}

      <View style={[styles.scoreBox, flash && styles.scoreFlash]}>
        <View style={styles.teamCol}>
          {m.logoH ? <Image source={{ uri: m.logoH }} style={styles.teamLogo} contentFit="contain" /> : null}
          <Text style={styles.team} numberOfLines={2}>{m.home}</Text>
        </View>
        <View style={{ alignItems: "center", minWidth: 90 }}>
          <Text style={styles.score}>{scoreText}</Text>
          {isLive ? (
            <Text style={styles.live}>En direct{m.minute || m.status?.elapsed ? ` · ${m.minute || m.status.elapsed}'` : ""}</Text>
          ) : isFinished ? (
            <Text style={styles.done}>Terminé</Text>
          ) : (
            <Text style={styles.done}>À venir</Text>
          )}
        </View>
        <View style={styles.teamCol}>
          {m.logoA ? <Image source={{ uri: m.logoA }} style={styles.teamLogo} contentFit="contain" /> : null}
          <Text style={styles.team} numberOfLines={2}>{m.away}</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {[
          { id: "resume", t: "Résumé" },
          { id: "stats", t: "Stats" },
          { id: "h2h", t: "H2H" },
        ].map((x) => (
          <TouchableOpacity key={x.id} style={[styles.tab, tab === x.id && styles.tabOn]} onPress={() => setTab(x.id)}>
            <Text style={[styles.tabT, tab === x.id && { color: "#fff" }]}>{x.t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
        {tab === "resume" && (
          events.length === 0 ? (
            <Text style={styles.emptyS}>
              {isFinished || isLive ? "Aucun événement pour l'instant" : "Le résumé s'affichera pendant le match"}
            </Text>
          ) : (
            events.map((e, i) => {
              const min = e.time?.elapsed ?? e.min ?? "";
              const type = e.type || e.detail || "";
              const player = e.player?.name || e.text || "";
              const detail = e.detail || e.assist?.name || "";
              return (
                <View key={i} style={styles.event}>
                  <Text style={styles.emin}>{min ? `${min}'` : ""}</Text>
                  <Text style={styles.etext}>{eventIcon(type)} {player}{detail ? ` · ${detail}` : ""}</Text>
                </View>
              );
            })
          )
        )}

        {tab === "stats" && (
          statsList.length === 0 ? (
            <Text style={styles.emptyS}>Stats pas encore dispo</Text>
          ) : (
            <>
              <Text style={styles.hint}>Plus la barre orange est longue, plus l'équipe de gauche domine cette stat</Text>
              {statsList.map((s, i) => {
                const l = typeof s.l === "string" && s.l.endsWith("%") ? parseFloat(s.l) : Number(s.l) || 0;
                const r = typeof s.r === "string" && s.r.endsWith("%") ? parseFloat(s.r) : Number(s.r) || 0;
                const total = l + r || 1;
                const lp = (l / total) * 100;
                return (
                  <View key={i} style={styles.stat}>
                    <View style={styles.statTop}>
                      <Text style={styles.sv}>{s.l ?? l}</Text>
                      <Text style={styles.sl}>{s.label || s.type}</Text>
                      <Text style={styles.sv}>{s.r ?? r}</Text>
                    </View>
                    <View style={styles.barBg}>
                      <View style={[styles.barL, { width: `${lp}%` }]} />
                      <View style={[styles.barR, { width: `${100 - lp}%` }]} />
                    </View>
                  </View>
                );
              })}
            </>
          )
        )}

        {tab === "h2h" && (
          h2h.length === 0 ? (
            <Text style={styles.emptyS}>Premier match entre ces 2 équipes (ou données H2H pas encore dispo)</Text>
          ) : (
            h2h.map((h, i) => (
              <View key={i} style={styles.event}>
                <Text style={styles.emin}>{h.date || ""}</Text>
                <Text style={styles.etext}>{h.home} {h.hs}-{h.as} {h.away}</Text>
              </View>
            ))
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { color: colors.text, fontWeight: "800", fontSize: 15 },
  subTitle: { color: colors.muted, fontSize: 11 },
  league: { color: colors.muted, textAlign: "center", marginTop: 8, fontSize: 13 },
  meta: { color: colors.muted, textAlign: "center", fontSize: 12, marginBottom: 8 },
  scoreBox: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginHorizontal: 14, padding: 16, backgroundColor: colors.card, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  scoreFlash: { borderColor: colors.primary },
  teamCol: { flex: 1, alignItems: "center" },
  teamLogo: { width: 40, height: 40, marginBottom: 6 },
  team: { color: colors.text, fontWeight: "700", fontSize: 13, textAlign: "center" },
  score: { color: colors.text, fontWeight: "900", fontSize: 28 },
  live: { color: colors.live, fontWeight: "700", fontSize: 12, marginTop: 4 },
  done: { color: colors.muted, fontSize: 12, marginTop: 4 },
  tabs: { flexDirection: "row", marginHorizontal: 14, marginTop: 14, gap: 8 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.card, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  tabOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabT: { color: colors.muted, fontWeight: "700" },
  event: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.card2 },
  emin: { color: colors.primary, fontWeight: "700", width: 40 },
  etext: { color: colors.text, flex: 1 },
  hint: { color: colors.muted, fontSize: 11, marginBottom: 12 },
  stat: { marginBottom: 14 },
  statTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  sv: { color: colors.text, fontWeight: "700", width: 40, textAlign: "center" },
  sl: { color: colors.muted, flex: 1, textAlign: "center", fontSize: 12 },
  barBg: { height: 6, borderRadius: 3, flexDirection: "row", overflow: "hidden", backgroundColor: colors.card2 },
  barL: { backgroundColor: colors.primary, height: 6 },
  barR: { backgroundColor: "#fff", height: 6, opacity: 0.35 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyT: { color: colors.text, fontWeight: "800", fontSize: 18, marginBottom: 8 },
  emptyS: { color: colors.muted, textAlign: "center", marginBottom: 16 },
  btn: { backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 24, paddingVertical: 14 },
  btnT: { color: "#fff", fontWeight: "800" },
});
