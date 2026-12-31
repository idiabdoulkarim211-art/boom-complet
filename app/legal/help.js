import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { colors } from "../../src/theme/colors";

const CATS = ["Compte", "Vidéo", "Argent", "Signalement", "Autre"];
const FAQ = [
  { q: "Je ne peux pas me connecter à mon compte", a: "Vérifie email/numéro et mot de passe. Utilise « mot de passe oublié » si besoin. Si ton compte est suspendu, écris au support catégorie Compte." },
  { q: "Ma vidéo ne se publie pas", a: "Vérifie ta connexion. Vidéo max 60 secondes. Réessaie en Wi-Fi. Si ça continue, envoie une capture catégorie Vidéo." },
  { q: "Quand est-ce que je reçois mon argent créateur ?", a: "Les retraits partent après validation (seuil minimum atteint). Le délai s'affiche dans Argent créateur une fois la demande faite." },
  { q: "Mon compte a été bloqué, que faire ?", a: "Écris au support catégorie Compte avec ton @pseudo. Tu peux contester une suspension depuis cet écran." },
];

export default function Help() {
  const [msg, setMsg] = useState("");
  const [title, setTitle] = useState("");
  const [cat, setCat] = useState("");
  const [user, setUser] = useState(null);
  const [sending, setSending] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [openFaq, setOpenFaq] = useState(-1);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null)).catch(() => {});
    (async () => {
      try {
        const { data: { user: u } } = await supabase.auth.getUser();
        if (!u) return;
        const { data } = await supabase
          .from("support_tickets")
          .select("*")
          .eq("user_id", u.id)
          .order("created_at", { ascending: false })
          .limit(10);
        setTickets(data || []);
      } catch (_) {}
    })();
  }, []);

  const send = async () => {
    if (!title.trim() || !msg.trim()) {
      Alert.alert("BOOM", "Écris un titre et ton message");
      return;
    }
    if (!cat) {
      Alert.alert("BOOM", "Choisis une catégorie");
      return;
    }
    setSending(true);
    try {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) {
        Alert.alert("BOOM", "Connecte-toi pour envoyer une demande");
        setSending(false);
        return;
      }
      const { data, error } = await supabase.from("support_tickets").insert({
        user_id: u.id,
        category: cat,
        title: title.trim().slice(0, 120),
        body: msg.trim().slice(0, 500),
        status: "open",
      }).select("id").single();
      if (error) throw error;
      Alert.alert("BOOM", `Demande #${String(data.id).slice(0, 8)} envoyée. On te répond sous 24h.`);
      setMsg("");
      setTitle("");
      const { data: list } = await supabase.from("support_tickets").select("*").eq("user_id", u.id).order("created_at", { ascending: false }).limit(10);
      setTickets(list || []);
    } catch (_) {
      Alert.alert("BOOM", "Envoi impossible, vérifie ta connexion");
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
        <Text style={styles.title}>Aide & Support</Text>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={styles.section}>Questions fréquentes</Text>
        {FAQ.map((f, i) => (
          <TouchableOpacity key={i} style={styles.faq} onPress={() => setOpenFaq(openFaq === i ? -1 : i)}>
            <Text style={styles.faqQ}>{f.q}</Text>
            {openFaq === i && <Text style={styles.faqA}>{f.a}</Text>}
          </TouchableOpacity>
        ))}

        <Text style={styles.section}>Écrire au support</Text>
        <View style={styles.pills}>
          {CATS.map((c) => (
            <TouchableOpacity key={c} style={[styles.pill, cat === c && styles.pillOn]} onPress={() => setCat(c)}>
              <Text style={{ color: cat === c ? "#fff" : colors.muted, fontWeight: "600" }}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput style={styles.input} placeholder="Titre court" placeholderTextColor={colors.muted} value={title} onChangeText={setTitle} maxLength={120} />
        <TextInput style={[styles.input, { minHeight: 120, textAlignVertical: "top" }]} multiline placeholder="Décris ton problème…" placeholderTextColor={colors.muted} value={msg} onChangeText={setMsg} maxLength={500} />
        <Text style={styles.counter}>{msg.length}/500</Text>
        <TouchableOpacity style={styles.btn} onPress={send} disabled={sending}>
          <Text style={styles.btnT}>{sending ? "Envoi…" : "Envoyer ma demande"}</Text>
        </TouchableOpacity>

        {tickets.length > 0 && (
          <>
            <Text style={styles.section}>Mes demandes</Text>
            {tickets.map((t) => (
              <View key={t.id} style={styles.ticket}>
                <Text style={styles.ticketT}>{t.category} · {t.title}</Text>
                <Text style={styles.meta}>{t.status === "open" ? "En attente" : t.status} · {t.created_at ? new Date(t.created_at).toLocaleDateString("fr-FR") : ""}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, textAlign: "center", color: colors.text, fontWeight: "900", fontSize: 17 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  section: { color: colors.text, fontWeight: "800", marginTop: 16, marginBottom: 8 },
  faq: { backgroundColor: colors.card, borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  faqQ: { color: colors.text, fontWeight: "700" },
  faqA: { color: colors.muted, marginTop: 8, lineHeight: 20 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  pill: { backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  input: { backgroundColor: colors.card, borderRadius: 12, padding: 12, color: colors.text, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  counter: { color: colors.muted, fontSize: 11, textAlign: "right" },
  btn: { backgroundColor: colors.primary, borderRadius: 14, padding: 14, alignItems: "center", marginTop: 8 },
  btnT: { color: "#fff", fontWeight: "800" },
  ticket: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.card2 },
  ticketT: { color: colors.text, fontWeight: "600" },
  meta: { color: colors.muted, fontSize: 12 },
});
