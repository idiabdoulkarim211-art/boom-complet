import { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Image } from "react-native";
import { fetchDay } from "../src/services/sports";

export default function BasicSport() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetchDay();
      if (r && r.error) { setError("Pas de connexion. Touche Actualiser."); }
      else { setItems((r && r.items) || []); }
    } catch (e) { setError("Pas de connexion. Touche Actualiser."); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const live = items.filter((m) => m.status === "LIVE");
  const rest = items.filter((m) => m.status !== "LIVE");

  function row(m) {
    const open = openId === m.id;
    const hasScore = m.hs != null && m.as != null;
    const ligue = [m.country, m.league].filter(Boolean).join(" - ");
    return (
      <TouchableOpacity key={m.id} style={s.card} onPress={() => setOpenId(open ? null : m.id)}>
        {!!ligue && <Text style={s.league}>{ligue}</Text>}
        <Text style={s.teams}>{m.home || "?"} - {m.away || "?"}</Text>
        <Text style={s.score}>{hasScore ? (m.hs + " - " + m.as) : "vs"}</Text>
        <Text style={s.time}>{m.status === "LIVE" ? ("EN DIRECT " + (m.time || "")) : (m.time || "")}</Text>
        {open && (
          <View>
            {(m.logoH || m.logoA) && (
              <View style={s.logos}>
                {!!m.logoH && <Image source={{ uri: m.logoH }} style={s.logo} resizeMode="contain" />}
                {!!m.logoA && <Image source={{ uri: m.logoA }} style={s.logo} resizeMode="contain" />}
              </View>
            )}
            <Text style={s.detail}>Ligue : {m.league || "?"} {"\n"}Pays : {m.country || "?"} {"\n"}Statut : {m.status || "?"} {"\n"}Heure : {m.time || "?"} {"\n"}Touche pour fermer.</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.title}>Sport Basic</Text>
      <Text style={s.sub}>Matchs du jour. Touche un match pour voir les logos.</Text>
      <TouchableOpacity style={s.button} onPress={load} disabled={loading}>
        <Text style={s.buttonText}>{loading ? "Chargement..." : "Actualiser"}</Text>
      </TouchableOpacity>
      {loading && <ActivityIndicator size="large" color="#FF7A00" style={s.loader} />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!loading && !error && items.length === 0 && <Text style={s.empty}>Aucun match aujourd'hui.</Text>}
      {live.length > 0 && (<>
        <Text style={s.section}>En direct maintenant</Text>
        {live.map(row)}
      </>)}
      {rest.length > 0 && (<>
        <Text style={s.section}>Matchs du jour</Text>
        {rest.map(row)}
      </>)}
      <Text style={s.help}>Pas de logo quand c'est fermé : ça économise les mégas.</Text>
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
  empty: { fontSize: 20, color: "#333", marginTop: 16 },
  section: { fontSize: 24, fontWeight: "bold", color: "#111", marginTop: 22, marginBottom: 10 },
  card: { borderWidth: 2, borderColor: "#ddd", borderRadius: 12, padding: 16, marginBottom: 12, backgroundColor: "#fff" },
  league: { fontSize: 16, color: "#777", marginBottom: 6 },
  teams: { fontSize: 21, fontWeight: "bold", color: "#111" },
  score: { fontSize: 28, fontWeight: "bold", color: "#FF7A00", marginTop: 6 },
  time: { fontSize: 18, color: "#555", marginTop: 6 },
  logos: { flexDirection: "row", justifyContent: "space-around", marginTop: 14 },
  logo: { width: 64, height: 64 },
  detail: { fontSize: 18, color: "#333", marginTop: 12, lineHeight: 26 },
  help: { fontSize: 17, color: "#666", marginTop: 10, textAlign: "center" }
});
