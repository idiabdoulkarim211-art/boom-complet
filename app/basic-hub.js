import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { useRouter } from "expo-router";

export default function BasicHub() {
  const router = useRouter();
  const go = (p) => router.push(p);
  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.title}>Mode Basic</Text>
      <Text style={s.sub}>Texte d'abord. Les photos et vidéos seulement quand tu touches. Pour économiser les mégas.</Text>
      <TouchableOpacity style={s.big} onPress={() => go("/basic-inscription")}><Text style={s.bigText}>Inscription / Connexion Basic</Text></TouchableOpacity>
      <TouchableOpacity style={s.big} onPress={() => go("/basic-home")}><Text style={s.bigText}>Accueil Basic</Text></TouchableOpacity>
      <TouchableOpacity style={s.big} onPress={() => go("/basic-photos")}><Text style={s.bigText}>Photos Basic</Text></TouchableOpacity>
      <TouchableOpacity style={s.big} onPress={() => go("/basic-sport")}><Text style={s.bigText}>Sport Basic</Text></TouchableOpacity>
      <TouchableOpacity style={s.big} onPress={() => go("/basic-profile")}><Text style={s.bigText}>Mon Profil Basic</Text></TouchableOpacity>
      <Text style={s.note}>Astuce : sur l'accueil basic, touche "Commentaires" sous une publication pour lire et écrire les commentaires.</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 36, fontWeight: "bold", color: "#111" },
  sub: { fontSize: 19, color: "#555", marginTop: 8, marginBottom: 20, lineHeight: 27 },
  big: { backgroundColor: "#FF7A00", borderRadius: 14, paddingVertical: 20, alignItems: "center", marginBottom: 14 },
  bigText: { color: "#fff", fontSize: 23, fontWeight: "bold" },
  note: { fontSize: 18, color: "#333", marginTop: 10, lineHeight: 26 }
});
