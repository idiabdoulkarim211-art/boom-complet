import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors } from "../../src/theme/colors";

const SECTIONS = [
  {
    title: "Qui peut utiliser Boom",
    body:
      "Tu dois avoir au moins 13 ans pour créer un compte. Si tu as moins de 13 ans, demande à un parent ou ne crée pas de compte.\n\nTu dois donner des infos vraies et garder ton mot de passe pour toi. Boom n'est jamais responsable si tu le donnes à quelqu'un d'autre.",
  },
  {
    title: "Ton compte",
    body:
      "Tu es responsable de ce que tu fais avec ton compte. Si quelqu'un d'autre l'utilise avec ta permission, c'est comme si c'était toi.\n\nTu peux supprimer ton compte à tout moment dans Paramètres → Se déconnecter / Supprimer le compte. Après suppression, les règles de Confidentialité s'appliquent pour l'effacement de tes données.",
  },
  {
    title: "Tes contenus et les règles",
    body:
      "Tu restes propriétaire de tes vidéos et photos.\n\nTu donnes à Boom la permission de les afficher, les partager dans l'app, et les montrer avec les pubs, seulement pour faire marcher Boom. Cette permission s'arrête quand tu supprimes le contenu.\n\nInterdit : contenus illégaux, harcèlement, haine, nudité ou contenu sexuel, danger pour les enfants, violence réelle, fausses infos dangereuses, spam, copier le contenu des autres sans permission.\n\nSi un contenu est signalé et vérifié, Boom peut le masquer, le supprimer, ou suspendre le compte. Voir aussi les Règles de la communauté.",
  },
  {
    title: "Publicités et argent créateur",
    body:
      "Boom affiche des pubs AdMob dans l'app.\n\nLes gains créateurs viennent des vues éligibles et des pubs. Ce n'est pas un salaire garanti : ils peuvent changer selon les vues et les règles des annonceurs.\n\nLe retrait suit les conditions de l'écran Argent créateur : seuil minimum, vérification d'identité, Orange Money / Moov Money / banque, délai de paiement affiché dans l'app.\n\nBoom peut retenir ou annuler des gains frauduleux (fausses vues, robots, auto-visionnages). Dans ce cas, le motif s'affiche dans l'historique Wallet.",
  },
  {
    title: "Suspension et contestation",
    body:
      "Boom peut limiter, masquer ou suspendre un compte qui casse ces Conditions, pour protéger les autres ou respecter la loi.\n\nQuand c'est possible, tu reçois un message dans l'app avec la raison simple. Tu peux contester dans Aide & Support, catégorie Compte.\n\nUne suspension grave ou répétée peut devenir définitive.",
  },
  {
    title: "Responsabilité",
    body:
      "Boom est fourni « tel quel », sans garantie que tout marche tout le temps (par exemple quand internet coupe).\n\nBoom n'est pas responsable des contenus des autres utilisateurs, ni des liens et pubs des annonceurs. Tu peux signaler tout contenu dans l'app avec Signaler.\n\nRien dans cette section n'enlève les droits que la loi te donne déjà.",
  },
  {
    title: "Changements et contact",
    body:
      "Si ces Conditions changent, la nouvelle version s'affiche ici avec sa nouvelle date et son nouveau numéro de version. Continuer à utiliser Boom après le changement vaut acceptation.\n\nPour toute question, utilise Aide & Support dans l'app (ou support@boom.app).",
  },
];

export default function Terms() {
  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.head}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Conditions d'utilisation</Text>
        <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
      </View>
      <Text style={styles.ver}>Version 3.2 · Dernière mise à jour : selon version de l'app</Text>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.block}>
            <View style={styles.bar} />
            <View style={{ flex: 1 }}>
              <Text style={styles.h}>{s.title}</Text>
              <Text style={styles.p}>{s.body}</Text>
            </View>
          </View>
        ))}
        <Text style={styles.accept}>
          En créant un compte ou en publiant, tu acceptes ces Conditions et la Confidentialité.
        </Text>
        <View style={styles.links}>
          <TouchableOpacity onPress={() => router.push("/legal/terms")}>
            <Text style={styles.link}>Conditions</Text>
          </TouchableOpacity>
          <Text style={{ color: colors.muted }}> · </Text>
          <TouchableOpacity onPress={() => router.push("/legal/privacy")}>
            <Text style={styles.link}>Confidentialité</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
          <Text style={styles.btnT}>J'ai compris</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn2} onPress={() => router.push("/legal/privacy")}>
          <Text style={styles.btn2T}>Lire la Confidentialité</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, color: colors.text, fontWeight: "900", fontSize: 17, textAlign: "center" },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  ver: { color: colors.muted, fontSize: 12, textAlign: "center", marginTop: 6, marginBottom: 4 },
  block: { flexDirection: "row", marginBottom: 20, gap: 10 },
  bar: { width: 3, backgroundColor: colors.primary, borderRadius: 2, marginTop: 4 },
  h: { color: colors.text, fontWeight: "800", fontSize: 16, marginBottom: 6 },
  p: { color: "#ccc", lineHeight: 22, fontSize: 14 },
  accept: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8 },
  links: { flexDirection: "row", marginTop: 8, marginBottom: 16 },
  link: { color: colors.primary, fontWeight: "700" },
  btn: { backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: "center", marginTop: 8 },
  btnT: { color: "#fff", fontWeight: "800", fontSize: 16 },
  btn2: { borderWidth: 1, borderColor: colors.primary, borderRadius: 14, padding: 14, alignItems: "center", marginTop: 10 },
  btn2T: { color: colors.primary, fontWeight: "700" },
});
