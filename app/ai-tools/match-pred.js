import React, { useEffect, useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { getMatchDetail } from "../../src/services/sports";
import { hasFootballKey } from "../../src/services/football";
import { colors } from "../../src/theme/colors";

export default function MatchPred() {
  const params = useLocalSearchParams();
  const id = params.id || params.matchId || "";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [match, setMatch] = useState(null);
  const [pred, setPred] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    setPred(null);
    try {
      if (!hasFootballKey()) {
        setError("Pas assez de données pour ce match");
        return;
      }
      if (!id) {
        setError("Match introuvable — ouvre un match depuis Sport");
        return;
      }
      const res = await getMatchDetail(id);
      if (res.error || !res.item) {
        setError(res.error || "Match introuvable, vérifie ta connexion");
        return;
      }
      setMatch(res.item);
      // Without form/H2H stats, be honest
      if (!res.item.events?.length && res.item.hs == null) {
        setError("Pas assez de données pour ce match");
        setPred(null);
      } else {
        // minimal honest split if score exists (finished) else no fake %
        setPred(null);
        setError("Pas assez de données pour ce match");
      }
    } catch (_) {
      setError("Match introuvable, vérifie ta connexion");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => { try { router.back(); } catch (_) { router.replace("/(tabs)/sports"); } }}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
        <Text style={styles.title}>AI Pronostic</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : error ? (
          <View style={styles.err}>
            <Text style={styles.errT}>{error}</Text>
            <TouchableOpacity style={styles.btn} onPress={load}><Text style={styles.btnT}>Réessayer</Text></TouchableOpacity>
          </View>
        ) : match ? (
          <>
            <View style={styles.card}>
              <View style={styles.teams}>
                <View style={styles.team}>
                  {match.logoH ? <Image source={{ uri: match.logoH }} style={styles.teamLogo} /> : <View style={styles.ph} />}
                  <Text style={styles.teamN}>{match.home}</Text>
                </View>
                <Text style={styles.vs}>VS</Text>
                <View style={styles.team}>
                  {match.logoA ? <Image source={{ uri: match.logoA }} style={styles.teamLogo} /> : <View style={styles.ph} />}
                  <Text style={styles.teamN}>{match.away}</Text>
                </View>
              </View>
              <Text style={styles.meta}>{match.league} · {match.date ? new Date(match.date).toLocaleString("fr-FR", { timeZone: "Africa/Niamey" }) : ""}</Text>
            </View>
            {pred && (
              <View style={styles.row}>
                {["1", "N", "2"].map((k) => (
                  <View key={k} style={[styles.box, pred.best === k && styles.boxOn]}>
                    <Text style={styles.boxK}>{k}</Text>
                    <Text style={styles.boxP}>{pred[k]}%</Text>
                  </View>
                ))}
              </View>
            )}
            <TouchableOpacity style={styles.btn} onPress={() => router.push(`/match/${match.id}`)}>
              <Text style={styles.btnT}>Voir le match</Text>
            </TouchableOpacity>
            <Text style={styles.disclaimer}>Pronostic informatif, ce n'est pas un pari. Le foot reste imprévisible.</Text>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 },
  back: { color: colors.text, fontSize: 26 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  title: { color: colors.text, fontWeight: "900", fontSize: 18 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  teams: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  team: { alignItems: "center", flex: 1 },
  teamLogo: { width: 48, height: 48 },
  ph: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.card2 },
  teamN: { color: colors.text, fontWeight: "700", marginTop: 8, textAlign: "center" },
  vs: { color: colors.muted, fontWeight: "900", fontSize: 18 },
  meta: { color: colors.muted, textAlign: "center", marginTop: 12, fontSize: 12 },
  row: { flexDirection: "row", gap: 10, marginTop: 16 },
  box: { flex: 1, backgroundColor: colors.card, borderRadius: 12, padding: 14, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  boxOn: { borderColor: colors.primary, backgroundColor: "rgba(255,106,0,0.12)" },
  boxK: { color: colors.muted, fontWeight: "700" },
  boxP: { color: colors.primary, fontWeight: "900", fontSize: 22, marginTop: 4 },
  btn: { backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: "center", marginTop: 20 },
  btnT: { color: "#fff", fontWeight: "800" },
  disclaimer: { color: colors.muted, fontSize: 11, textAlign: "center", marginTop: 16 },
  err: { alignItems: "center", marginTop: 40 },
  errT: { color: colors.text, textAlign: "center", marginBottom: 16 },
});
