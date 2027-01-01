import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Dimensions,
  ActivityIndicator, RefreshControl,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors } from "../../src/theme/colors";

const { height: H, width: W } = Dimensions.get("window");

export default function HomeFeed() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [active, setActive] = useState(0);
  const viewed = useRef(new Set());
  const watchTimer = useRef(null);
  const pendingView = useRef(null);
  const VideoRef = useRef(null);
  const [videoOk, setVideoOk] = useState(false);

  useEffect(() => {
    try {
      const av = require("expo-av");
      if (av?.Video) {
        VideoRef.current = av.Video;
        setVideoOk(true);
      }
    } catch (_) {
      setVideoOk(false);
    }
  }, []);

  const load = useCallback(async () => {
    setError("");
    try {
      const { fetchFeed } = require("../../src/services/posts");
      const res = await fetchFeed(20, 0);
      if (res && Array.isArray(res.items)) {
        setItems(res.items);
        if (res.error) setError(res.error);
      } else if (Array.isArray(res)) {
        setItems(res);
      } else {
        setItems([]);
      }
    } catch (_) {
      setError("Impossible de charger les vidéos, vérifie ta connexion");
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return () => {
      if (watchTimer.current) clearTimeout(watchTimer.current);
    };
  }, []);

  const onViewable = useRef(({ viewableItems }) => {
    if (watchTimer.current) {
      clearTimeout(watchTimer.current);
      watchTimer.current = null;
    }
    if (!viewableItems?.length) return;
    const idx = viewableItems[0].index ?? 0;
    setActive(idx);
    const item = viewableItems[0].item;
    if (!item?.id) return;
    const key = String(item.id);
    if (viewed.current.has(key)) return;
    pendingView.current = item;
    watchTimer.current = setTimeout(() => {
      const it = pendingView.current;
      if (!it?.id) return;
      const k = String(it.id);
      if (viewed.current.has(k)) return;
      viewed.current.add(k);
      try {
        const { recordView } = require("../../src/services/wallet");
        recordView(it.id, it.user_id).catch(() => {});
      } catch (_) {}
    }, 3000);
  }).current;

  const onLike = async (postId) => {
    try {
      const { toggleLike } = require("../../src/services/auth");
      await toggleLike(postId);
    } catch (_) {}
  };

  if (loading) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} />
      </View>
    );
  }

  if (!items.length) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <Text style={styles.brand}>BOOM</Text>
          <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
            <TouchableOpacity onPress={() => { try { router.push("/live"); } catch (_) {} }}>
              <Text style={styles.live}>LIVE</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }} hitSlop={10}>
              <Text style={{ fontSize: 18 }}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.empty}>
          <Text style={styles.emptyT}>{error || "Aucune vidéo pour le moment"}</Text>
          <Text style={styles.hint}>Publie la première depuis Créer</Text>
          <TouchableOpacity style={styles.retry} onPress={() => { setLoading(true); load(); }}>
            <Text style={styles.retryT}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const VideoComp = videoOk ? VideoRef.current : null;

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { top: insets.top + 4 }]}>
        <Text style={styles.brand}>BOOM</Text>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <TouchableOpacity onPress={() => { try { router.push("/live"); } catch (_) {} }}>
            <Text style={styles.live}>LIVE</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }} hitSlop={10}>
            <Text style={{ fontSize: 18 }}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={H}
        decelerationRate="fast"
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 80 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item, index }) => {
          const p = item.profiles || {};
          const uri = item.media_url || item.image_url;
          const isVideo = item.media_type === "video";
          return (
            <View style={{ width: W, height: H, backgroundColor: "#000" }}>
              {isVideo && uri && VideoComp ? (
                <VideoComp
                  source={{ uri }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                  shouldPlay={index === active}
                  isLooping
                  isMuted={false}
                />
              ) : uri ? (
                <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card }]} />
              )}
              <View style={[styles.meta, { bottom: insets.bottom + 70 }]}>
                <Text style={styles.user}>@{p.username || "—"}</Text>
                <Text style={styles.caption} numberOfLines={2}>{item.caption || ""}</Text>
              </View>
              <View style={[styles.actions, { bottom: insets.bottom + 100 }]}>
                <TouchableOpacity onPress={() => onLike(item.id)} style={styles.act}>
                  <Text style={styles.actIcon}>♡</Text>
                  <Text style={styles.actN}>{item.likes_count || 0}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { try { router.push(`/social/comments?postId=${item.id}`); } catch (_) {} }}
                  style={styles.act}
                >
                  <Text style={styles.actIcon}>💬</Text>
                  <Text style={styles.actN}>{item.comments_count || 0}</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: { color: "#fff", fontWeight: "900", fontSize: 20, textShadowColor: "#000", textShadowRadius: 4 },
  live: { color: colors.live, fontWeight: "800" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyT: { color: colors.text, fontWeight: "700", textAlign: "center" },
  hint: { color: colors.muted, marginTop: 8 },
  retry: { marginTop: 16, backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12 },
  retryT: { color: "#fff", fontWeight: "800" },
  meta: { position: "absolute", left: 14, right: 80 },
  user: { color: "#fff", fontWeight: "800", fontSize: 15, textShadowColor: "#000", textShadowRadius: 4 },
  caption: { color: "#fff", marginTop: 4, textShadowColor: "#000", textShadowRadius: 4 },
  actions: { position: "absolute", right: 12, alignItems: "center", gap: 16 },
  act: { alignItems: "center" },
  actIcon: { fontSize: 28, color: "#fff" },
  actN: { color: "#fff", fontSize: 12, marginTop: 2 },
});
