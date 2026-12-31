import { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Image } from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../src/lib/supabase";
import { signOut } from "../src/services/auth";

export default function BasicProfil() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [posts, setPosts] = useState(0);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [showAvatar, setShowAvatar] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    let uid = null;
    try {
      const { data } = await supabase.auth.getUser();
      uid = data && data.user ? data.user.id : null;
    } catch (e) {}
    try {
      const raw = await AsyncStorage.getItem("boom-user");
      if (raw) {
        const u = JSON.parse(raw);
        if (u.fullName) setFullName(u.fullName);
        if (u.username) setUsername(u.username);
        if (u.avatar_url) setAvatarUrl(u.avatar_url);
        if (u.fullName || u.username) setConnected(true);
      }
    } catch (e) {}
    if (uid) {
      setConnected(true);
      try {
        const { data: prof } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
        if (prof) {
          if (prof.full_name) setFullName(prof.full_name);
          if (prof.username) setUsername(prof.username);
          setBio(prof.bio || "");
          if (prof.avatar_url) setAvatarUrl(prof.avatar_url);
        }
        const pc = await supabase.from("posts").select("*", { count: "exact", head: true }).eq("user_id", uid);
        const fo = await supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", uid);
        const fi = await supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", uid);
        setPosts(pc.count || 0);
        setFollowers(fo.count || 0);
        setFollowing(fi.count || 0);
      } catch (e) { setError("Pas de connexion. Touche Actualiser."); }
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function logout() {
    try { await signOut(); } catch (e) {}
    try { await AsyncStorage.removeItem("boom-user"); } catch (e) {}
    router.replace("/basic-inscription");
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.title}>Mon Profil Basic</Text>
      <Text style={s.sub}>Texte seulement. Pas de pub.</Text>
      <TouchableOpacity style={s.button} onPress={load} disabled={loading}>
        <Text style={s.buttonText}>{loading ? "Chargement..." : "Actualiser"}</Text>
      </TouchableOpacity>
      {loading && <ActivityIndicator size="large" color="#FF7A00" style={s.loader} />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!loading && !connected && (<View>
        <Text style={s.empty}>Tu n'es pas connecté.</Text>
        <TouchableOpacity style={s.bigBtn} onPress={() => router.push("/basic-inscription")}>
          <Text style={s.bigBtnText}>Inscription / Connexion Basic</Text>
        </TouchableOpacity>
      </View>)}
      {connected && (<View>
        <View style={s.head}>
          <View style={s.avatar}><Text style={s.avatarText}>{(fullName || username || "?").slice(0, 1).toUpperCase()}</Text></View>
          <View>
            <Text style={s.name}>{fullName || "Sans nom"}</Text>
            {!!username && <Text style={s.username}>@{username}</Text>}
          </View>
        </View>
        {!!bio && <Text style={s.bio}>{bio}</Text>}
        <Text style={s.counts}>{posts} publications {"\n"}{followers} abonnés {"\n"}{following} abonnements</Text>
        {!!avatarUrl && !showAvatar && (
          <TouchableOpacity style={s.photoBtn} onPress={() => setShowAvatar(true)}>
            <Text style={s.photoBtnText}>Toucher pour voir ma photo</Text>
          </TouchableOpacity>
        )}
        {!!avatarUrl && showAvatar && (<View style={s.photoWrap}>
          <Image source={{ uri: avatarUrl }} style={s.photo} resizeMode="cover" />
          <TouchableOpacity onPress={() => setShowAvatar(false)}><Text style={s.closePhoto}>Cacher la photo</Text></TouchableOpacity>
        </View>)}
        <TouchableOpacity style={s.menuBtn} onPress={() => router.push("/basic-home")}><Text style={s.menuText}>Accueil Basic</Text></TouchableOpacity>
        <TouchableOpacity style={s.menuBtn} onPress={() => router.push("/basic-sport")}><Text style={s.menuText}>Sport Basic</Text></TouchableOpacity>
        <TouchableOpacity style={s.logoutBtn} onPress={logout}><Text style={s.logoutText}>Se déconnecter</Text></TouchableOpacity>
      </View>)}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 34, fontWeight: "bold", color: "#111" },
  sub: { fontSize: 18, color: "#555", marginTop: 6, marginBottom: 16 },
  button: { backgroundColor: "#FF7A00", borderRadius: 12, paddingVertical: 16, alignItems: "center", marginBottom: 16 },
  buttonText: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  loader: { marginTop: 24 },
  error: { color: "#c00", fontSize: 19, fontWeight: "bold", marginTop: 12 },
  empty: { fontSize: 21, color: "#333", marginTop: 10, marginBottom: 16 },
  bigBtn: { backgroundColor: "#FF7A00", borderRadius: 12, paddingVertical: 18, alignItems: "center" },
  bigBtnText: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  head: { flexDirection: "row", alignItems: "center", marginTop: 10, marginBottom: 12 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: "#FF7A00", alignItems: "center", justifyContent: "center", marginRight: 14 },
  avatarText: { color: "#fff", fontSize: 34, fontWeight: "bold" },
  name: { fontSize: 26, fontWeight: "bold", color: "#111" },
  username: { fontSize: 20, color: "#555" },
  bio: { fontSize: 20, color: "#111", lineHeight: 28, marginBottom: 12 },
  counts: { fontSize: 20, color: "#333", lineHeight: 30, marginBottom: 16 },
  photoBtn: { borderWidth: 2, borderColor: "#FF7A00", borderRadius: 12, paddingVertical: 16, alignItems: "center", marginBottom: 16 },
  photoBtnText: { fontSize: 20, fontWeight: "bold", color: "#FF7A00" },
  photoWrap: { alignItems: "center", marginBottom: 16 },
  photo: { width: 160, height: 160, borderRadius: 80, backgroundColor: "#eee" },
  closePhoto: { fontSize: 18, color: "#FF7A00", fontWeight: "bold", marginTop: 10 },
  menuBtn: { borderWidth: 2, borderColor: "#ddd", borderRadius: 12, paddingVertical: 18, alignItems: "center", marginBottom: 12 },
  menuText: { fontSize: 22, fontWeight: "bold", color: "#111" },
  logoutBtn: { borderWidth: 2, borderColor: "#c00", borderRadius: 12, paddingVertical: 16, alignItems: "center", marginTop: 8 },
  logoutText: { fontSize: 20, fontWeight: "bold", color: "#c00" }
});
