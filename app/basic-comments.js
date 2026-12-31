import { useEffect, useState, useCallback } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "../src/lib/supabase";

export default function BasicComments() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const id = params.postId || params.id || "";
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState(null);

  const load = useCallback(async () => {
    if (!id) { setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const { data, error: e } = await supabase.from("comments").select("id, body, created_at, user_id, profiles(username, full_name)").eq("post_id", id).order("created_at", { ascending: true });
      if (e) throw e;
      setList(data || []);
    } catch (err) { setError("Pas de connexion. Touche Actualiser."); }
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (data && data.user) setUserId(data.user.id);
      } catch (e) {}
    })();
  }, []);

  async function send() {
    const body = text.trim().slice(0, 300);
    if (!body || sending) return;
    if (!userId) { setError("Connecte-toi d'abord en basic."); return; }
    if (!id) { setError("Publication introuvable."); return; }
    setSending(true);
    setError("");
    try {
      const { error: e } = await supabase.from("comments").insert({ post_id: id, user_id: userId, body });
      if (e) throw e;
      setText("");
      await load();
    } catch (err) { setError("Envoi impossible, réessaie."); }
    setSending(false);
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.title}>Commentaires Basic</Text>
      <Text style={s.sub}>Texte seulement, pas de pub.</Text>
      {!id && (<View>
        <Text style={s.empty}>Aucune publication choisie.</Text>
        <TouchableOpacity style={s.button} onPress={() => router.push("/basic-home")}>
          <Text style={s.buttonText}>Aller à l'accueil basic</Text>
        </TouchableOpacity>
      </View>)}
      {!!id && (<>
        <TouchableOpacity style={s.button} onPress={load} disabled={loading}>
          <Text style={s.buttonText}>{loading ? "Chargement..." : "Actualiser"}</Text>
        </TouchableOpacity>
        {loading && <ActivityIndicator size="large" color="#FF7A00" style={s.loader} />}
        {!!error && <Text style={s.error}>{error}</Text>}
        {!loading && list.length === 0 && <Text style={s.empty}>Aucun commentaire pour le moment. Écris le premier !</Text>}
        {list.map((c) => (
          <View key={c.id} style={s.card}>
            <Text style={s.author}>{(c.profiles && (c.profiles.full_name || c.profiles.username)) || "Utilisateur"}</Text>
            <Text style={s.body}>{c.body}</Text>
            {!!c.created_at && <Text style={s.date}>{new Date(c.created_at).toLocaleDateString("fr-FR")}</Text>}
          </View>
        ))}
        <Text style={s.label}>Ton commentaire</Text>
        <TextInput style={s.input} value={text} onChangeText={setText} placeholder="Écris doucement..." placeholderTextColor="#888" multiline />
        <TouchableOpacity style={s.sendBtn} onPress={send} disabled={sending}>
          <Text style={s.buttonText}>{sending ? "Envoi..." : "Envoyer"}</Text>
        </TouchableOpacity>
      </>)}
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
  card: { borderWidth: 2, borderColor: "#ddd", borderRadius: 12, padding: 16, marginBottom: 12, backgroundColor: "#fff" },
  author: { fontSize: 20, fontWeight: "bold", color: "#111", marginBottom: 6 },
  body: { fontSize: 20, color: "#111", lineHeight: 28 },
  date: { fontSize: 16, color: "#777", marginTop: 8 },
  label: { fontSize: 20, fontWeight: "bold", color: "#111", marginTop: 16, marginBottom: 8 },
  input: { borderWidth: 2, borderColor: "#ccc", borderRadius: 12, padding: 16, fontSize: 20, color: "#111", minHeight: 70, textAlignVertical: "top" },
  sendBtn: { backgroundColor: "#FF7A00", borderRadius: 12, paddingVertical: 18, alignItems: "center", marginTop: 14, marginBottom: 20 }
});
