import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  useWindowDimensions, ActivityIndicator, RefreshControl, Alert,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

export default function Profile() {
  const { width } = useWindowDimensions();
  const cell = Math.floor((width - 6) / 3);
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
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      let uid = null;
      let profile = null;
      try {
        const { supabase } = require("../../src/lib/supabase");
        const { data: { user: su } } = await supabase.auth.getUser();
        uid = su?.id || null;
        if (uid) {
          const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
          profile = data;
          const { count } = await supabase
            .from("posts")
            .select("id", { count: "exact", head: true })
            .eq("user_id", uid);
          const { data: posts } = await supabase
            .from("posts")
            .select("id, media_url, image_url")
            .eq("user_id", uid)
            .order("created_at", { ascending: false })
            .limit(30);
          setGrid(posts || []);
          setUser((u) => ({
            ...u,
            fullName: profile?.full_name || u.fullName,
            username: profile?.username || u.username,
            bio: profile?.bio || "",
            avatar_url: profile?.avatar_url || null,
            posts: count || (posts || []).length || 0,
          }));
        }
      } catch (_) {}

      if (!uid) {
        try {
          const raw = await AsyncStorage.getItem("boom-user");
          if (raw) {
            const j = JSON.parse(raw);
            setUser((u) => ({
              ...u,
              fullName: j.fullName || j.full_name || u.fullName,
              username: j.username || u.username,
              avatar_url: j.avatar_url || null,
            }));
          }
        } catch (_) {}
        setGrid([]);
      }
    } catch (_) {
      /* never crash */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onLogout = async () => {
    try {
      const { signOut } = require("../../src/services/auth");
      await signOut();
    } catch (_) {}
    try {
      await AsyncStorage.multiRemove(["boom-logged", "boom-user"]);
    } catch (_) {}
    try {
      router.replace("/");
    } catch (_) {}
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root} edges={["top"]}>
        <ActivityIndicator color="#ff6a00" style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.top}>
        <Text style={styles.title}>Profil</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TouchableOpacity
            onPress={() => { try { router.push("/profile-edit/edit"); } catch (_) {} }}
            hitSlop={10}
            style={{ marginRight: 14 }}
          >
            <Text style={{ fontSize: 18 }}>📷</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }} hitSlop={10}>
            <Text style={{ fontSize: 18 }}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            tintColor="#ff6a00"
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.av}>
            {user.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={styles.avImg} contentFit="cover" />
            ) : (
              <Text style={styles.avLetter}>{(user.username || "?")[0].toUpperCase()}</Text>
            )}
          </View>
          <Text style={styles.name}>{user.fullName || "Toi"}</Text>
          <Text style={styles.user}>@{user.username || "boom.user"}</Text>
          {!!user.bio && <Text style={styles.bio}>{user.bio}</Text>}
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statN}>{user.posts}</Text>
              <Text style={styles.statL}>Posts</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statN}>{user.followers}</Text>
              <Text style={styles.statL}>Abonnés</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statN}>{user.following}</Text>
              <Text style={styles.statL}>Abonnements</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => { try { router.push("/profile-edit/edit"); } catch (_) {} }}
          >
            <Text style={styles.editT}>Modifier le profil</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.outBtn} onPress={onLogout}>
            <Text style={styles.outT}>Se deconnecter</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.grid}>
          {grid.length === 0 ? (
            <Text style={styles.empty}>Aucune publication</Text>
          ) : (
            grid.map((p) => (
              <View key={String(p.id)} style={{ width: cell, height: cell * 1.2, margin: 1 }}>
                <Image
                  source={{ uri: p.media_url || p.image_url }}
                  style={{ width: "100%", height: "100%", backgroundColor: "#141414" }}
                  contentFit="cover"
                />
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0a" },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  title: { color: "#fff", fontWeight: "900", fontSize: 20 },
  header: { alignItems: "center", paddingHorizontal: 16 },
  av: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avImg: { width: 88, height: 88 },
  avLetter: { color: "#ff6a00", fontWeight: "900", fontSize: 32 },
  name: { color: "#fff", fontWeight: "800", fontSize: 18, marginTop: 12 },
  user: { color: "#a3a3a3", marginTop: 2 },
  bio: { color: "#ccc", marginTop: 8, textAlign: "center" },
  stats: { flexDirection: "row", justifyContent: "center", marginTop: 16 },
  stat: { alignItems: "center", marginHorizontal: 14 },
  statN: { color: "#fff", fontWeight: "900", fontSize: 16 },
  statL: { color: "#a3a3a3", fontSize: 12, marginTop: 2 },
  editBtn: {
    marginTop: 16,
    backgroundColor: "#141414",
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  editT: { color: "#fff", fontWeight: "700" },
  outBtn: { marginTop: 10, padding: 10 },
  outT: { color: "#ff6a00", fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", marginTop: 16, paddingHorizontal: 1 },
  empty: { color: "#666", textAlign: "center", width: "100%", marginTop: 24 },
});
