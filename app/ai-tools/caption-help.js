import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, Alert,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors } from "../../src/theme/colors";

const TONES = ["Viral", "Drôle", "Pro", "Sport", "Amour"];
const LENGTHS = ["Court", "Long"];
const IDEAS = ["Fête au village", "Match de foot", "Mon business"];

const TEMPLATES = {
  Viral: {
    Court: [
      (t) => `${t} 🔥 qui d'autre ? #Boom #Niger #Viral`,
      (t) => `Tu vas revoir ça 10 fois : ${t} #BoomNation`,
      (t) => `${t} — comme au quartier ⚡ #Niger #Boom`,
    ],
    Long: [
      (t) => `${t}\nOn vit ça pour de vrai. Like si tu ressens pareil 🔥\n#Boom #Niger #Viral #Afrique`,
      (t) => `Écoute bien… ${t}\nTag quelqu'un qui doit voir ça.\n#BoomNation #Niger`,
      (t) => `${t}\nDu Niger pour le monde. On ne lâche rien 💪\n#Boom #Viral`,
    ],
  },
  Drôle: {
    Court: [
      (t) => `${t} 😂 jure c'est réel #Boom`,
      (t) => `Moi après ${t.toLowerCase()} 😭 #Niger #Humour`,
      (t) => `${t} — mon père va me tuer 😂 #Boom`,
    ],
    Long: [
      (t) => `${t}\nJe voulais juste tester… résultat 😂\n#Boom #Niger #Humour`,
      (t) => `Histoire vraie : ${t}\nQui a déjà vécu ça ? 🙋‍♂️\n#BoomNation`,
      (t) => `${t}\nMon niveau de concentration : 0\n#Boom #Drôle`,
    ],
  },
  Pro: {
    Court: [
      (t) => `${t}. Travail. Discipline. #Business #Niger`,
      (t) => `${t} — étape par étape 📈 #Boom`,
      (t) => `Focus : ${t} #Entrepreneur #Niger`,
    ],
    Long: [
      (t) => `${t}\nOn construit chaque jour. Pas de raccourci.\n#Business #Niger #Boom`,
      (t) => `${t}\nSi tu rêves grand, commence petit aujourd'hui.\n#Entrepreneur #Afrique`,
      (t) => `${t}\nLa constance bat le talent. #Boom #Pro`,
    ],
  },
  Sport: {
    Court: [
      (t) => `${t} ⚽ allez les Mena ! #Foot #Niger`,
      (t) => `${t} — pure énergie 💪 #Sport #Boom`,
      (t) => `Match day : ${t} #CAN #Niger`,
    ],
    Long: [
      (t) => `${t}\nLe foot unit le Niger. On est ensemble 🇳🇬\n#Foot #Boom #Sport`,
      (t) => `${t}\nEntraînement, sueur, victoire.\n#Sport #Niger`,
      (t) => `${t}\nQui gagne ce soir ? Dis en commentaire ⚽\n#BoomNation`,
    ],
  },
  Amour: {
    Court: [
      (t) => `${t} ❤️ #Amour #Boom`,
      (t) => `Pour toi : ${t} 💛 #Niger`,
      (t) => `${t} — mon cœur dit oui #Boom`,
    ],
    Long: [
      (t) => `${t}\nDes moments simples, des souvenirs forts ❤️\n#Amour #Niger #Boom`,
      (t) => `${t}\nÀ ceux qui restent, même dans le silence.\n#BoomNation`,
      (t) => `${t}\nL'amour aussi se célèbre en vidéo.\n#Amour #Boom`,
    ],
  },
};

export default function CaptionHelp() {
  const [idea, setIdea] = useState("");
  const [tone, setTone] = useState("Viral");
  const [len, setLen] = useState("Court");
  const [options, setOptions] = useState([]);
  const [selected, setSelected] = useState(-1);
  const [copied, setCopied] = useState(-1);

  const generate = () => {
    if (!idea.trim()) {
      Alert.alert("BOOM", "Écris d'abord ton idée");
      return;
    }
    const list = TEMPLATES[tone]?.[len] || TEMPLATES.Viral.Court;
    const seed = Date.now() % list.length;
    const three = [0, 1, 2].map((i) => list[(seed + i) % list.length](idea.trim()));
    setOptions(three);
    setSelected(0);
  };

  const copy = async (text, idx) => {
    try {
      const { Share } = require("react-native");
      await Share.share({ message: text });
      setCopied(idx);
      setTimeout(() => setCopied(-1), 2000);
    } catch (_) {
      Alert.alert("Copié", text);
      setCopied(idx);
      setTimeout(() => setCopied(-1), 2000);
    }
  };

  const useCaption = async () => {
    if (selected < 0 || !options[selected]) {
      Alert.alert("BOOM", "Choisis une légende");
      return;
    }
    const text = options[selected];
    try {
      if (Clipboard?.setStringAsync) await Clipboard.setStringAsync(text);
    } catch (_) {}
    try {
      router.back();
    } catch (_) {}
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={{ position: "absolute", top: 8, right: 16, zIndex: 10 }}>
        <TouchableOpacity onPress={() => { try { require("expo-router").router.push("/settings"); } catch (_) {} }} hitSlop={10}>
          <Text style={{ fontSize: 18 }}>⚙️</Text>
        </TouchableOpacity>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>AI Légende</Text>
            <Text style={styles.sub}>Écris ta légende en 5 secondes</Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
          <TextInput
            style={styles.input}
            placeholder="Ton idée…"
            placeholderTextColor={colors.muted}
            value={idea}
            onChangeText={setIdea}
            multiline
            maxLength={120}
          />
          <Text style={styles.counter}>{idea.length}/120</Text>
          <View style={styles.row}>
            {IDEAS.map((x) => (
              <TouchableOpacity key={x} style={styles.pill} onPress={() => setIdea(x)}>
                <Text style={styles.pillT}>{x}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>Ton</Text>
          <View style={styles.row}>
            {TONES.map((x) => (
              <TouchableOpacity key={x} style={[styles.pill, tone === x && styles.pillOn]} onPress={() => setTone(x)}>
                <Text style={[styles.pillT, tone === x && { color: "#fff" }]}>{x}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.label}>Longueur</Text>
          <View style={styles.row}>
            {LENGTHS.map((x) => (
              <TouchableOpacity key={x} style={[styles.pill, len === x && styles.pillOn]} onPress={() => setLen(x)}>
                <Text style={[styles.pillT, len === x && { color: "#fff" }]}>{x}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={styles.gen} onPress={generate}>
            <Text style={styles.genT}>Générer</Text>
          </TouchableOpacity>
          {options.map((o, i) => (
            <TouchableOpacity key={i} style={[styles.card, selected === i && styles.cardOn]} onPress={() => setSelected(i)}>
              <Text style={styles.cardT}>{o}</Text>
              <TouchableOpacity onPress={() => copy(o, i)}>
                <Text style={{ color: copied === i ? colors.success : colors.primary, marginTop: 8 }}>
                  {copied === i ? "Copié !" : "Copier"}
                </Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
          {options.length > 0 && (
            <TouchableOpacity onPress={generate}><Text style={styles.more}>Autres idées</Text></TouchableOpacity>
          )}
        </ScrollView>
        <TouchableOpacity style={styles.use} onPress={useCaption}>
          <Text style={styles.genT}>Utiliser cette légende</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 },
  back: { color: colors.text, fontSize: 26 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  title: { color: colors.text, fontWeight: "900", fontSize: 18 },
  sub: { color: colors.muted, fontSize: 12 },
  input: { backgroundColor: colors.card, borderRadius: 12, padding: 14, color: colors.text, minHeight: 80, textAlignVertical: "top", marginTop: 12 },
  counter: { color: colors.muted, fontSize: 11, textAlign: "right", marginTop: 4 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  pill: { backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillT: { color: colors.muted, fontWeight: "600" },
  label: { color: colors.text, fontWeight: "700", marginTop: 14 },
  gen: { backgroundColor: colors.primary, borderRadius: 14, padding: 14, alignItems: "center", marginTop: 16 },
  genT: { color: "#fff", fontWeight: "800", fontSize: 16 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginTop: 10, borderWidth: 1, borderColor: colors.border },
  cardOn: { borderColor: colors.primary, borderWidth: 2 },
  cardT: { color: colors.text, fontSize: 15, lineHeight: 22 },
  more: { color: colors.primary, textAlign: "center", marginTop: 12, fontWeight: "700" },
  use: { margin: 16, backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: "center" },
});
