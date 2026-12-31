import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  useWindowDimensions, Alert, ActivityIndicator, RefreshControl,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { signOut } from "../../src/services/auth";
import { router } from "expo-router";
import { showRewarded } from "../../src/services/admob";
import AdBanner from "../../src/components/AdBanner";
import { supabase } from "../../src/lib/supabase";

export default function Profile() {
  const { width } = useWindowDimensions();
  const cell = (width - 4) / 3;
  const [user, setUser] = useState({
    fullName: "Toi",
    username: "boom.user",
    bio: "",
    avatar_url: null,
    followers: 0,
    following: 0,
    posts: 0,
  });
  const [grid, setGrid] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rewardLoading, setRewardLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [audience, setAudience] = useState("Public");

  const load = useCallback(async () => {
    try {
      let uid = null;
      try {
        const { data: { user: su } } = await supabase.auth.getUser();
        uid = su?.id || null;
      } catch (_) {}

      // AsyncStorage secours
      try {
        const raw = await AsyncStorage.getItem("boom-user");
        if (raw) {
          const u = JSON.parse(raw);
          setUser((p) => ({
            ...p,
            fullName: u.fullName || p.fullName,
            username: u.username || p.username,
            avatar_url: u.avatar_url || p.avatar_url,
          }));
        }
      } catch (_) {}

      if (uid) {
        const { data: prof } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
        if (prof) {
          setUser((p) => ({
            ...p,
            fullName: prof.full_name || p.fullName,
            username: prof.username || p.username,
            bio: prof.bio || "",
            avatar_url: prof.avatar_url || p.avatar_url,
          }));
        }
        // counts
        try {
          const { count: pc } = await supabase.from("posts").select("*", { count: "exact", head: true }).eq("user_id", uid);
          const { count: fo } = await supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", uid);
          const { count: fi } = await supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", uid);
          setUser((p) => ({
            ...p,
            posts: pc || 0,
            followers: fo || 0,
            following: fi || 0,
          }));
        } catch (_) {}
        try {
          const { data: posts } = await supabase
            .from("posts")
            .select("id, media_url, image_url")
            .eq("user_id", uid)
            .order("created_at", { ascending: false })
            .limit(30);
          if (posts?.length) {
            setGrid(posts.map((x) => ({ id: String(x.id), uri: x.media_url || x.image_url })).filter((x) => x.uri));
          } else {
            setGrid([]);
          }
        } catch (_) {
          setGrid([]);
        }
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const logout = async () => {
    try {
      await signOut();
      await AsyncStorage.multiRemove(["boom-logged", "boom-user"]);
      router.replace("/");
    } catch (_) {
      Alert.alert("BOOM", "Déconnexion impossible. Réessaie.");
    }
  };

  const onReward = async () => {
    setRewardLoading(true);
    try {
      const ok = await showRewarded();
      Alert.alert("BOOM", ok ? "Pub vue — merci !" : "Pub non disponible pour le moment.");
    } catch (_) {
      Alert.alert("BOOM", "Pub non disponible pour le moment.");
    } finally {
      setRewardLoading(false);
    }
  };

  const go = (path, label) => {
    try {
      router.push(path);
    } catch (_) {
      Alert.alert("BOOM", (label || "Page") + " : bientôt");
    }
  };

  const chips = [
    ["Enregistrés", "/social/saved"],
    ["Abonnés", "/social/followers"],
    ["Amis proches", "/social/close-friends"],
    ["Créateur", "/creator/wallet"],
    ["Vérifié", "/profile-edit/verify"],
    ["Highlights", "/social/highlights"],
  ];

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#ff6a00" />}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <Image
          source={{ uri: user.avatar_url || "" }}
          style={styles.cover}
          contentFit="cover"
        />
        <View style={styles.avatarWrap}>
          <Image
            source={{ uri: user.avatar_url || "" + encodeURIComponent(user.username) }}
            style={styles.avatar}
            contentFit="cover"
          />
          <TouchableOpacity style={styles.plus} onPress={() => Alert.alert("BOOM", "Changer la photo : bientôt")}>
            <Text style={{ color: "#fff", fontWeight: "800" }}>+</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.info}>
          <Text style={styles.name}>{user.fullName} <Text style={{ color: "#ff6a00" }}>✓</Text></Text>
          <Text style={styles.user}>@{user.username}</Text>
          {!!user.bio && <Text style={styles.bio}>{user.bio}</Text>}
          <View style={styles.stats}>
            <View style={styles.stat}><Text style={styles.sn}>{user.posts}</Text><Text style={styles.sl}>Posts</Text></View>
            <View style={styles.stat}><Text style={styles.sn}>{user.followers}</Text><Text style={styles.sl}>Abonnés</Text></View>
            <View style={styles.stat}><Text style={styles.sn}>{user.following}</Text><Text style={styles.sl}>Abonnements</Text></View>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.edit} onPress={() => go("/profile-edit/edit", "Modifier")}>
              <Text style={styles.editT}>Modifier</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => go("/profile-edit/qr", "QR")}>
              <Text style={{ color: "#fff" }}>QR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => go("/settings", "Réglages")}>
              <Text style={{ color: "#fff" }}>⚙️</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
            {chips.map(([label, path]) => (
              <TouchableOpacity key={label} style={styles.chip} onPress={() => go(path, label)}>
                <Text style={styles.chipT}>{label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.audRow}>
{["Public","Privé","Avec mes amis","Moi uniquement"].map((a)=>(
<TouchableOpacity key={a} style={[styles.audBtn, audience===a && styles.audBtnOn]} onPress={()=>setAudience(a)}><Text style={[styles.audTxt, audience===a && styles.audTxtOn]}>{a}</Text></TouchableOpacity>
))}
</View>
{loading ? (
          <ActivityIndicator color="#ff6a00" style={{ marginTop: 20 }} />
        ) : grid.length === 0 ? (
          <Text style={styles.empty}>Aucune publication pour le moment</Text>
        ) : (
          <View style={styles.grid}>
            {grid.map((g) => (
              <TouchableOpacity key={g.id} onPress={() => Alert.alert("BOOM", "Détail post : bientôt")}>
                <Image source={{ uri: g.uri }} style={{ width: cell, height: cell, backgroundColor: "#111", borderRadius: 10 }} contentFit="cover" />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.reward} onPress={onReward} disabled={rewardLoading}>
          {rewardLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnT}>Regarder une pub</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.logout} onPress={logout}>
          <Text style={styles.btnT}>Se déconnecter</Text>
        </TouchableOpacity>
        <AdBanner />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
audRow:{flexDirection:"row",flexWrap:"wrap",gap:8,paddingHorizontal:16,marginTop:14,marginBottom:4},audBtn:{borderWidth:1,borderColor:"#333",backgroundColor:"#141414",paddingVertical:7,paddingHorizontal:12,borderRadius:999},audBtnOn:{borderColor:"#ff6a00",backgroundColor:"#ff6a00"},audTxt:{color:"#ccc",fontSize:12,fontWeight:"700"},audTxtOn:{color:"#fff"},
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  cover: { width: "100%", height: 160, backgroundColor: "#1a1a1a" },
  avatarWrap: { alignItems: "center", marginTop: -40 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: "#0a0a0a", backgroundColor: "#222" },
  plus: { position: "absolute", right: "38%", bottom: 0, backgroundColor: "#ff6a00", width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  info: { paddingHorizontal: 16, marginTop: 8 },
  name: { color: "#fff", fontWeight: "900", fontSize: 22, textAlign: "center" },
  user: { color: "#888", textAlign: "center", marginTop: 2 },
  bio: { color: "#ccc", textAlign: "center", marginTop: 8, fontSize: 14, lineHeight: 20 },
  stats: { flexDirection: "row", justifyContent: "center", gap: 28, marginTop: 14 },
  stat: { alignItems: "center" },
  sn: { color: "#fff", fontWeight: "800", fontSize: 18 },
  sl: { color: "#888", fontSize: 13 },
  actions: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 14 },
  edit: { backgroundColor: "#ff6a00", borderRadius: 14, paddingHorizontal: 22, paddingVertical: 12 },
  editT: { color: "#fff", fontWeight: "800" },
  iconBtn: { backgroundColor: "#262626", borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12 },
  chip: { backgroundColor: "#141414", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8, borderWidth: 1, borderColor: "#2a2a2a" },
  chipT: { color: "#fff", fontSize: 12, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 2, marginTop: 16 },
  empty: { color: "#888", textAlign: "center", marginTop: 30, marginBottom: 10 },
  reward: { marginHorizontal: 16, marginTop: 16, backgroundColor: "#262626", borderRadius: 16, padding: 16, alignItems: "center" },
  logout: { marginHorizontal: 16, marginTop: 10, marginBottom: 28, backgroundColor: "#ff6a00", borderRadius: 16, padding: 16, alignItems: "center" },
  btnT: { color: "#fff", fontWeight: "800" },
});
