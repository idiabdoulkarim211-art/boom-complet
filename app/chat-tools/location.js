import React, { useState } from "react";
import {
View, Text,
TouchableOpacity,
StyleSheet, Alert
} from "react-native";
import { router } from "expo-router";
import {
getMyLocation,
sendLocalNotification
} from "../../lib/permissions";

export default function Location() {
const [pos, setPos] = useState(null);
const [load, setLoad] = useState(false);

async function send() {
try {
setLoad(true);
const loc = await getMyLocation();
if (!loc) {
setLoad(false);
Alert.alert(
"GPS refuse",
"Autorise le GPS pour BOOM"
);
return;
}
const txt = loc.coords.latitude
.toFixed(5)
+ ", " +
loc.coords.longitude
.toFixed(5);
setPos(txt);
await sendLocalNotification(
"Position envoyee", txt);
setLoad(false);
} catch (e) {
setLoad(false);
Alert.alert("Erreur GPS",
String(e));
}
}

return (
<View style={styles.root}>
<Text style={styles.logo}>
BOOM
</Text>
<Text style={styles.title}>
Envoyer ma position
</Text>
<View style={styles.map}>
<Text style={{ color: "#666" }}>
{pos || "Carte (GPS a brancher)"}
</Text>
</View>
<TouchableOpacity
style={styles.btn}
onPress={send}>
<Text style={styles.btnT}>
{load ? "GPS en cours..." :
"Envoyer la localisation"}
</Text>
</TouchableOpacity>
</View>
);
}

const styles = StyleSheet.create({
root: { flex: 1,
backgroundColor: "#0a0a0a",
paddingTop: 52,
paddingHorizontal: 16 },
logo: { color: "#ff6a00",
fontWeight: "900" },
title: { color: "#fff",
fontWeight: "800", fontSize: 20,
marginVertical: 12 },
map: { flex: 1,
backgroundColor: "#141414",
borderRadius: 16,
alignItems: "center",
justifyContent: "center",
marginVertical: 12 },
btn: { backgroundColor: "#ff6a00",
borderRadius: 12, padding: 14,
alignItems: "center",
marginBottom: 24 },
btnT: { color: "#fff",
fontWeight: "800" },
});
