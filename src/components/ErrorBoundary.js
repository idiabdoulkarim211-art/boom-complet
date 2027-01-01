import { View, Text, Pressable } from "react-native";

export default function ErrorBoundary({ error, retry }) {
  return (
    <View style={{ flex: 1, backgroundColor: "#0a0a0a", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700", marginBottom: 8, textAlign: "center" }}>
        Oups, un probleme est survenu
      </Text>
      <Text style={{ color: "#aaaaaa", marginBottom: 16, textAlign: "center" }}>
        Cet ecran n'a pas pu se charger.
      </Text>
      <Pressable onPress={retry} style={{ backgroundColor: "#FF6B00", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 }}>
        <Text style={{ color: "#fff", fontWeight: "700" }}>Reessayer</Text>
      </Pressable>
    </View>
  );
}
