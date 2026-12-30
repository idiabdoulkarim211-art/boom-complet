import React, {
useState, useEffect
} from "react";
import {
View, Text,
TouchableOpacity,
StyleSheet, ScrollView
} from "react-native";
import AsyncStorage from
"@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { callPhone, sendSms }
from "../../lib/phone";

export default function Contact() {
const [users, setUsers] = useState([]);
useEffect(() => { loadUsers(); }, []);

async function loadUsers() {
try {
const raw = await AsyncStorage
.getItem("boom-users");
let list = raw ? JSON.parse(raw) : [];
if (!Array.isArray(list)) {
list = Object.values(list || {});
}
const meRaw = await AsyncStorage
.getItem("boom-user");
const me = meRaw ? JSON.parse(meRaw) : null;
if (me && me.phone) {
list = list.filter(
u => u.phone !== me.phone);
}
setUsers(list);
} catch (e) {
setUsers([]);
}
}
return (
<ScrollView style={styles.root}>
<Text style={styles.logo}>BOOM</Text>
<Text style={styles.title}>
Envoyer un contact
</Text>
{users.length === 0 ? (
<Text style={styles.empty}>
Aucun utilisateur pour le moment
</Text>
) : null}
{users.map((u, i) => {
const name = u.name || u.username
|| u.displayName || u.phone
|| "Utilisateur";
return (
<View key={String(u.phone || i)}
style={styles.row}>
<View style={styles.info}>
<Text style={styles.name}>
{name}
</Text>
<Text style={styles.phone}>
{u.phone || "Pas de numero"}
</Text>
</View>
{u.phone ? (
<View style={styles.btns}>
<TouchableOpacity
style={styles.btn}
onPress={() => callPhone(u.phone)}>
<Text style={styles.btnT}>
Appel
</Text>
</TouchableOpacity>
<TouchableOpacity
style={styles.btn2}
onPress={() => sendSms(u.phone)}>
<Text style={styles.btnT}>
SMS
</Text>
</TouchableOpacity>
</View>
) : null}
</View>
);
})}
</ScrollView>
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
empty: { color: "#888",
marginTop: 20 },
row: { flexDirection: "row",
justifyContent: "space-between",
alignItems: "center",
backgroundColor: "#141414",
borderRadius: 12, padding: 12,
marginBottom: 10 },
info: { flex: 1 },
name: { color: "#fff",
fontWeight: "700" },
phone: { color: "#999",
marginTop: 2 },
btns: { flexDirection: "row" },
btn: { backgroundColor: "#ff6a00",
borderRadius: 8,
paddingVertical: 8,
paddingHorizontal: 12,
marginLeft: 8 },
btn2: { backgroundColor: "#222",
borderRadius: 8,
borderWidth: 1,
borderColor: "#ff6a00",
paddingVertical: 8,
paddingHorizontal: 12,
marginLeft: 8 },
btnT: { color: "#fff",
fontWeight: "800", fontSize: 12 },
});
