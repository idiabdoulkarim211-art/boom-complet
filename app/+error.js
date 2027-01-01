import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { router } from "expo-router";

export default function GlobalError({ error, retry }) {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Oups, un probleme est survenu</Text>
      <Text style={styles.msg}>Cet ecran n'a pas pu se charger.</Text>
      {!!error?.message && (
        <Text style={styles.detail} numberOfLines={3}>{String(error.message)}</Text>
      )}
      <TouchableOpacity style={styles.btn} onPress={() => { try { retry?.(); } catch (_) {} }}>
        <Text style={styles.btnT}>Reessayer</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.btn, styles.btn2]}
        onPress={() => {
          try { router.replace("/(tabs)/index"); } catch (_) {
            try { router.replace("/"); } catch (_) {}
          }
        }}
      >
        <Text style={styles.btnT}>Retour Accueil</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a", alignItems: "center", justifyContent: "center", padding: 24 },
  title: { color: "#fff", fontWeight: "900", fontSize: 18, textAlign: "center" },
  msg: { color: "#a3a3a3", marginTop: 8, textAlign: "center" },
  detail: { color: "#666", marginTop: 12, fontSize: 11, textAlign: "center" },
  btn: { marginTop: 20, backgroundColor: "#ff6a00", borderRadius: 24, paddingHorizontal: 28, paddingVertical: 14 },
  btn2: { backgroundColor: "#1a1a1a", marginTop: 12 },
  btnT: { color: "#fff", fontWeight: "800" },
});
