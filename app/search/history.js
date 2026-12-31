import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors } from "../../src/theme/colors";

export default function Screen() {
  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => { try { router.back(); } catch (_) {} }}><Text style={styles.back}>←</Text></TouchableOpacity>
        <Text style={styles.title}>Historique</Text>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
      </View>
      <View style={styles.empty}>
        <Text style={styles.emptyT}>Aucune recherche pour le moment</Text>
        <Text style={styles.hint}>Tes recherches récentes apparaîtront ici</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, textAlign: "center", color: colors.text, fontWeight: "900", fontSize: 17 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyT: { color: colors.text, fontWeight: "700", textAlign: "center" },
  hint: { color: colors.muted, marginTop: 8, textAlign: "center" },
});
