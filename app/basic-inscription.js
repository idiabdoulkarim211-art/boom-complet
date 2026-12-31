import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { signUpPhone, signInPhone } from "../src/services/auth";

export default function BasicInscription() {
  const router = useRouter();
  const [mode, setMode] = useState("inscription");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isInscription = mode === "inscription";

  async function submit() {
    setError("");
    if (phone.replace(/\D/g, "").length < 8) { setError("Numéro invalide. Écris ton numéro complet."); return; }
    if (password.length < 6) { setError("Mot de passe trop court. 6 lettres au moins."); return; }
    if (isInscription && fullName.trim().length < 2) { setError("Écris ton nom complet."); return; }
    setLoading(true);
    try {
      if (isInscription) {
        const cleanUser = username.trim().toLowerCase().replace(/\s+/g, "") || ("user" + phone.replace(/\D/g, "").slice(-6));
        await signUpPhone({ fullPhone: phone, password, fullName: fullName.trim(), username: cleanUser });
      } else {
        await signInPhone({ fullPhone: phone, password });
      }
      router.replace("/basic-home");
    } catch (e) {
      setError(e?.message || "Erreur. Réessaie doucement.");
    } finally { setLoading(false); }
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.title}>Boom Basic</Text>
      <Text style={s.sub}>Sans gaspiller les mégas. Pas de pub, pas de vidéo.</Text>
      <View style={s.row}>
        <TouchableOpacity style={[s.tab, isInscription && s.tabOn]} onPress={() => { setMode("inscription"); setError(""); }}><Text style={[s.tabText, isInscription && s.tabTextOn]}>Inscription</Text></TouchableOpacity>
        <TouchableOpacity style={[s.tab, !isInscription && s.tabOn]} onPress={() => { setMode("connexion"); setError(""); }}><Text style={[s.tabText, !isInscription && s.tabTextOn]}>Connexion</Text></TouchableOpacity>
      </View>
      {isInscription && (<>
        <Text style={s.label}>Ton nom complet</Text>
        <TextInput style={s.input} value={fullName} onChangeText={setFullName} placeholder="Ex: Amina Diallo" placeholderTextColor="#888" />
      </>)}
      <Text style={s.label}>Ton numéro de téléphone</Text>
      <TextInput style={s.input} value={phone} onChangeText={setPhone} placeholder="Ex: 96 00 00 00" placeholderTextColor="#888" keyboardType="phone-pad" />
      {isInscription && (<>
        <Text style={s.label}>Nom que les gens vont voir (si tu veux)</Text>
        <TextInput style={s.input} value={username} onChangeText={setUsername} placeholder="Ex: amina96" placeholderTextColor="#888" autoCapitalize="none" />
      </>)}
      <Text style={s.label}>Mot de passe</Text>
      <TextInput style={s.input} value={password} onChangeText={setPassword} placeholder="6 lettres au moins" placeholderTextColor="#888" secureTextEntry autoCapitalize="none" />
      {!!error && <Text style={s.error}>{error}</Text>}
      <TouchableOpacity style={s.button} onPress={submit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" size="large" /> : <Text style={s.buttonText}>{isInscription ? "Créer mon compte" : "Se connecter"}</Text>}
      </TouchableOpacity>
      <Text style={s.help}>{isInscription ? "Déjà un compte ? Touche Connexion en haut." : "Pas encore de compte ? Touche Inscription en haut."}</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, backgroundColor: "#fff" },
  title: { fontSize: 36, fontWeight: "bold", color: "#111" },
  sub: { fontSize: 18, color: "#555", marginTop: 8, marginBottom: 24 },
  row: { flexDirection: "row", gap: 12 },
  tab: { flex: 1, paddingVertical: 16, borderRadius: 12, borderWidth: 2, borderColor: "#ddd", alignItems: "center" },
  tabOn: { backgroundColor: "#FF7A00", borderColor: "#FF7A00" },
  tabText: { fontSize: 20, fontWeight: "bold", color: "#333" },
  tabTextOn: { color: "#fff" },
  label: { fontSize: 20, fontWeight: "bold", marginTop: 20, marginBottom: 8, color: "#111" },
  input: { borderWidth: 2, borderColor: "#ccc", borderRadius: 12, padding: 18, fontSize: 20, color: "#111", backgroundColor: "#fff" },
  error: { color: "#c00", fontSize: 19, fontWeight: "bold", marginTop: 16 },
  button: { backgroundColor: "#FF7A00", borderRadius: 14, paddingVertical: 20, alignItems: "center", marginTop: 28 },
  buttonText: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  help: { fontSize: 17, color: "#666", marginTop: 18, textAlign: "center" }
});
