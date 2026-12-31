import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert, TextInput, Modal,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { colors } from "../../src/theme/colors";

const MIN_WITHDRAW = 5000; // FCFA

export default function Wallet() {
  const [user, setUser] = useState(null);
  const [balance, setBalance] = useState(null);
  const [totalEarned, setTotalEarned] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(false);
  const [method, setMethod] = useState("orange");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) {
        setUser(null);
        setLoading(false);
        return;
      }
      setUser(u);
      const { data: w, error: we } = await supabase
        .from("wallet")
        .select("*")
        .eq("user_id", u.id)
        .maybeSingle();
      if (we && we.code !== "42P01") {
        // table missing or other
        setBalance(0);
        setTotalEarned(0);
      } else if (w) {
        setBalance(Number(w.balance) || 0);
        setTotalEarned(Number(w.total_earned) || 0);
      } else {
        setBalance(0);
        setTotalEarned(0);
      }
      const { data: h } = await supabase
        .from("withdrawals")
        .select("*")
        .eq("user_id", u.id)
        .order("created_at", { ascending: false })
        .limit(10);
      setHistory(h || []);
    } catch (_) {
      setError("Impossible de charger ton argent");
      setBalance(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const requestWithdraw = async () => {
    if (!user || submitting) return;
    const m = parseInt(amount, 10);
    if (!m || m < MIN_WITHDRAW) {
      Alert.alert("BOOM", `Minimum de retrait : ${MIN_WITHDRAW} FCFA`);
      return;
    }
    if (balance == null || m > balance) {
      Alert.alert("BOOM", "Solde insuffisant");
      return;
    }
    if (!phone.trim()) {
      Alert.alert("BOOM", "Entre ton numéro ou compte");
      return;
    }
    setSubmitting(true);
    try {
      const { error: e } = await supabase.from("withdrawals").insert({
        user_id: user.id,
        amount: m,
        method,
        account: phone.trim(),
        status: "pending",
      });
      if (e) throw e;
      setModal(false);
      setAmount("");
      Alert.alert("BOOM", "Demande envoyée. Statut : en attente.");
      load();
    } catch (_) {
      Alert.alert("BOOM", "Envoi impossible, réessaie");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user && !loading) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Text style={styles.title}>Argent créateur</Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyT}>Connecte-toi pour voir ton argent</Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.replace("/")}><Text style={styles.btnT}>Se connecter</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const canWithdraw = balance != null && balance >= MIN_WITHDRAW;
  const progress = balance != null ? Math.min(1, balance / MIN_WITHDRAW) : 0;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
        <Text style={styles.title}>Argent créateur</Text>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.emptyT}>{error}</Text>
            <TouchableOpacity style={styles.btn} onPress={load}><Text style={styles.btnT}>Réessayer</Text></TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.label}>Solde disponible</Text>
              <Text style={styles.money}>{Number(balance || 0).toLocaleString("fr-FR")} FCFA</Text>
              <Text style={styles.meta}>Gagné avec les vues de tes vidéos + les pubs regardées par tes fans</Text>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${progress * 100}%` }]} />
              </View>
              <Text style={styles.meta}>
                {canWithdraw
                  ? "Seuil atteint, tu peux retirer"
                  : `Encore ${Math.max(0, MIN_WITHDRAW - (balance || 0)).toLocaleString("fr-FR")} FCFA pour retirer (min. ${MIN_WITHDRAW.toLocaleString("fr-FR")} FCFA)`}
              </Text>
            </View>
            <View style={styles.row}>
              <View style={styles.mini}>
                <Text style={styles.n}>{Number(totalEarned || 0).toLocaleString("fr-FR")}</Text>
                <Text style={styles.l}>Total gagné</Text>
              </View>
              <View style={styles.mini}>
                <Text style={styles.n}>{history.filter((h) => h.status === "pending").length}</Text>
                <Text style={styles.l}>En attente</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.btn, !canWithdraw && { backgroundColor: colors.card2 }]}
              onPress={() => canWithdraw && setModal(true)}
              disabled={!canWithdraw}
            >
              <Text style={styles.btnT}>
                {canWithdraw ? "Retirer mon argent" : `Retirer à partir de ${MIN_WITHDRAW.toLocaleString("fr-FR")} FCFA`}
              </Text>
            </TouchableOpacity>

            <Text style={styles.section}>Historique des retraits</Text>
            {history.length === 0 ? (
              <Text style={styles.meta}>Pas encore de demande de retrait</Text>
            ) : history.map((h) => (
              <View key={h.id} style={styles.hist}>
                <Text style={styles.histT}>{Number(h.amount).toLocaleString("fr-FR")} FCFA · {h.method}</Text>
                <Text style={styles.meta}>
                  {h.status === "pending" ? "En attente" : h.status === "paid" ? "Payé" : h.status}
                  {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString("fr-FR")}` : ""}
                </Text>
              </View>
            ))}
            <Text style={[styles.meta, { marginTop: 16 }]}>
              Les gains viennent des pubs AdMob. Boom partage avec les créateurs selon les vues éligibles. Pas de faux gains.
            </Text>
          </>
        )}
      </ScrollView>

      <Modal visible={modal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modal}>
            <Text style={styles.title}>Retrait</Text>
            <Text style={styles.meta}>Orange Money, Moov Money ou PayPal / banque</Text>
            <View style={styles.pills}>
              {[
                { id: "orange", label: "Orange Money" },
                { id: "moov", label: "Moov Money" },
                { id: "paypal", label: "PayPal" },
                { id: "bank", label: "Banque" },
              ].map((m) => (
                <TouchableOpacity key={m.id} style={[styles.pill, method === m.id && styles.pillOn]} onPress={() => setMethod(m.id)}>
                  <Text style={{ color: method === m.id ? "#fff" : colors.muted, fontWeight: "600" }}>{m.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={styles.input} placeholder="Numéro ou email compte" placeholderTextColor={colors.muted} value={phone} onChangeText={setPhone} />
            <TextInput style={styles.input} placeholder="Montant FCFA" placeholderTextColor={colors.muted} keyboardType="number-pad" value={amount} onChangeText={setAmount} />
            <TouchableOpacity style={styles.btn} onPress={requestWithdraw} disabled={submitting}>
              <Text style={styles.btnT}>{submitting ? "Envoi…" : "Confirmer le retrait"}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setModal(false)} style={{ marginTop: 12, alignItems: "center" }}>
              <Text style={{ color: colors.muted }}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, textAlign: "center", color: colors.text, fontWeight: "900", fontSize: 17 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.primary },
  label: { color: colors.muted },
  money: { color: colors.primary, fontSize: 32, fontWeight: "900", marginVertical: 8 },
  meta: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  barBg: { height: 6, backgroundColor: colors.card2, borderRadius: 3, marginVertical: 10, overflow: "hidden" },
  barFill: { height: 6, backgroundColor: colors.primary },
  row: { flexDirection: "row", gap: 10, marginTop: 14 },
  mini: { flex: 1, backgroundColor: colors.card, borderRadius: 12, padding: 14 },
  n: { color: colors.text, fontWeight: "900", fontSize: 18 },
  l: { color: colors.muted, marginTop: 4 },
  btn: { marginTop: 12, backgroundColor: colors.primary, borderRadius: 12, padding: 14, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "800" },
  section: { color: colors.text, fontWeight: "800", marginTop: 20, marginBottom: 8 },
  hist: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.card2 },
  histT: { color: colors.text, fontWeight: "600" },
  center: { alignItems: "center", marginTop: 40, padding: 20 },
  emptyT: { color: colors.text, fontWeight: "700", textAlign: "center" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modal: { backgroundColor: colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 12 },
  pill: { backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  input: { backgroundColor: colors.card, borderRadius: 12, padding: 12, color: colors.text, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
});
