import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { supabase } from "../../src/lib/supabase";
import { uploadMedia } from "../../src/services/posts";
import { colors } from "../../src/theme/colors";

export default function EditProfile() {
  const [user, setUser] = useState(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [website, setWebsite] = useState("");
  const [avatar, setAvatar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [userOk, setUserOk] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data: { user: u } } = await supabase.auth.getUser();
        if (!u) {
          setLoading(false);
          return;
        }
        setUser(u);
        const { data } = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
        if (data) {
          setFullName(data.full_name || "");
          setUsername(data.username || "");
          setBio(data.bio || "");
          setWebsite(data.website || "");
          setAvatar(data.avatar_url || null);
        } else {
          const local = await AsyncStorage.getItem("boom-user");
          if (local) {
            try {
              const j = JSON.parse(local);
              setFullName(j.full_name || j.name || "");
              setUsername(j.username || "");
            } catch (_) {}
          }
        }
      } catch (_) {}
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!username.trim()) return;
    const t = setTimeout(async () => {
      const un = username.trim().toLowerCase().replace(/\s+/g, "");
      if (!un || !user) return;
      const { data } = await supabase.from("profiles").select("id").eq("username", un).maybeSingle();
      setUserOk(!data || data.id === user.id);
    }, 800);
    return () => clearTimeout(t);
  }, [username, user]);

  const pickAvatar = async () => {
    try {
      const ImagePicker = require("expo-image-picker");
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("BOOM", "Autorise l'accès à la galerie");
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaType ? [ImagePicker.MediaType.Images] : ImagePicker.MediaTypeOptions?.Images,
        quality: 0.85,
      });
      if (res.canceled || !res.assets?.[0]) return;
      setAvatar(res.assets[0].uri);
      setDirty(true);
    } catch (_) {
      Alert.alert("BOOM", "Galerie indisponible");
    }
  };

  const save = async () => {
    if (!user || saving) return;
    const un = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!un) {
      setError("Pseudo requis");
      return;
    }
    if (!userOk) {
      setError("Pseudo déjà pris");
      return;
    }
    setSaving(true);
    setError("");
    try {
      let avatarUrl = avatar;
      if (avatar && avatar.startsWith("file")) {
        avatarUrl = await uploadMedia(avatar, user.id, "image");
      }
      const { error: e } = await supabase.from("profiles").upsert({
        id: user.id,
        username: un,
        full_name: fullName.trim().slice(0, 40),
        bio: bio.slice(0, 150),
        website: website.trim(),
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      });
      if (e) throw e;
      await AsyncStorage.setItem("boom-user", JSON.stringify({
        id: user.id, username: un, full_name: fullName, avatar_url: avatarUrl,
      }));
      setDirty(false);
      Alert.alert("BOOM", "Profil mis à jour");
      router.back();
    } catch (err) {
      setError(err?.message || "Connexion lente, réessaie");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <Text style={{ color: colors.text, textAlign: "center", marginTop: 40 }}>Connecte-toi pour modifier ton profil</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.head}>
          <TouchableOpacity onPress={() => {
            if (dirty) Alert.alert("Quitter ?", "Quitter sans enregistrer ?", [
              { text: "Continuer à modifier", style: "cancel" },
              { text: "Quitter", onPress: () => router.back() },
            ]);
            else router.back();
          }}><Text style={styles.back}>←</Text></TouchableOpacity>
          <Text style={styles.title}>Modifier le profil</Text>
          <Image source={require("../../assets/logo.png")} style={styles.logo} contentFit="contain" />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <TouchableOpacity style={styles.avWrap} onPress={pickAvatar}>
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.av} contentFit="cover" />
            ) : (
              <View style={[styles.av, { alignItems: "center", justifyContent: "center" }]}>
                <Text style={{ color: colors.primary, fontSize: 28 }}>📷</Text>
              </View>
            )}
            <Text style={styles.change}>Changer la photo</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Nom complet</Text>
          <TextInput style={styles.input} value={fullName} onChangeText={(v) => { setFullName(v); setDirty(true); }} placeholderTextColor={colors.muted} placeholder="Ton nom" maxLength={40} />

          <Text style={styles.label}>Nom d'utilisateur</Text>
          <View style={styles.userRow}>
            <Text style={{ color: colors.muted }}>@</Text>
            <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} value={username} autoCapitalize="none" onChangeText={(v) => { setUsername(v.toLowerCase().replace(/\s/g, "")); setDirty(true); }} placeholderTextColor={colors.muted} placeholder="pseudo" />
          </View>
          {username.length > 0 && (
            <Text style={{ color: userOk ? colors.success : colors.danger, fontSize: 12, marginBottom: 8 }}>
              {userOk ? "Disponible" : "Déjà pris, essaie autre chose"}
            </Text>
          )}

          <Text style={styles.label}>Bio</Text>
          <TextInput style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]} value={bio} onChangeText={(v) => { setBio(v); setDirty(true); }} multiline maxLength={150} placeholderTextColor={colors.muted} placeholder="Quelques mots sur toi" />
          <Text style={styles.counter}>{bio.length}/150</Text>

          <Text style={styles.label}>Lien</Text>
          <TextInput style={styles.input} value={website} onChangeText={(v) => { setWebsite(v); setDirty(true); }} autoCapitalize="none" placeholderTextColor={colors.muted} placeholder="https://" />

          {!!error && <Text style={styles.err}>{error}</Text>}
        </ScrollView>
        <TouchableOpacity
          style={[styles.btn, (!dirty || !userOk || saving) && { opacity: 0.5 }]}
          onPress={save}
          disabled={!dirty || !userOk || saving}
        >
          <Text style={styles.btnT}>{saving ? "Enregistrement…" : dirty ? "Enregistrer" : "Modifie un champ pour enregistrer"}</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  back: { color: colors.text, fontSize: 26, width: 32 },
  title: { flex: 1, textAlign: "center", color: colors.text, fontWeight: "900", fontSize: 17 },
  logo: { width: 36, height: 36, shadowColor: "#ff6a00", shadowOpacity: 0.85, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  avWrap: { alignItems: "center", marginVertical: 16 },
  av: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.card2 },
  change: { color: colors.primary, fontWeight: "700", marginTop: 8 },
  label: { color: colors.muted, fontSize: 12, marginBottom: 4, marginTop: 8 },
  input: { backgroundColor: colors.card, borderRadius: 12, padding: 12, color: colors.text, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  userRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  counter: { color: colors.muted, fontSize: 11, textAlign: "right" },
  err: { color: colors.danger, marginTop: 8 },
  btn: { margin: 16, backgroundColor: colors.primary, borderRadius: 14, padding: 16, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "800" },
});
