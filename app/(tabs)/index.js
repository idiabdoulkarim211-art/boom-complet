import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Dimensions,
  ActivityIndicator, RefreshControl,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
let Video;
try { Video = require("expo-av").Video; } catch (e) { Video = () => null; }
if (Video && !Video.RESIZE_MODE_COVER) Video.RESIZE_MODE_COVER = "cover";
import { fetchFeed } from "../../src/services/posts";
import { toggleLike } from "../../src/services/auth";
import { recordView } from "../../src/services/wallet";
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

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetchFeed(20, 0);
      if (res && res.items) {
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

  useEffect(() => { load(); }, [load]);

  // Vue comptée seulement après 3 secondes de regard continu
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
      recordView(it.id, it.user_id).catch(() => {});
    }, 3000);
  }).current;

  useEffect(() => {
    return () => {
      if (watchTimer.current) clearTimeout(watchTimer.current);
    };
  }, []);

  const onLike = async (postId) => {
    try { await toggleLike(postId); } catch (_) {}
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
          <TouchableOpacity onPress={() => router.push("/live")}><Text style={styles.live}>LIVE</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => { try { router.push("/settings"); } catch (_) {} }} hitSlop={10}>
            <Text style={{ fontSize: 18 }}>⚙️</Text>
          </TouchableOpacity>
        </View>
        </View>
        <View style={styles.empty}>
          <Text style={styles.emptyT}>{error || "Aucune vidéo pour le moment"}</Text>
          <Text style={styles.hint}>Publie la première depuis Créer</Text>
          <TouchableOpacity style={styles.retry} onPress={load}><Text style={styles.retryT}>Réessayer</Text></TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { top: insets.top + 4 }]}>
        <Text style={styles.brand}>BOOM</Text>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <TouchableOpacity onPress={() => router.push("/live")}><Text style={styles.live}>LIVE</Text></TouchableOpacity>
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
        renderItem={({ item, index }) => {
          const p = item.profiles || {};
          const uri = item.media_url || item.image_url;
          const isVideo = item.media_type === "video";
          return (
            <View style={{ width: W, height: H, backgroundColor: "#000" }}>
              {isVideo && uri ? (
                <Video
                  source={{ uri }}
                  style={StyleSheet.absoluteFill}
                  resizeMode={ResizeMode.COVER}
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
                <TouchableOpacity onPress={() => router.push(`/social/comments?postId=${item.id}`)} style={styles.act}>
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
  topBar: { position: "absolute", left: 16, right: 16, zIndex: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { color: "#fff", fontWeight: "900", fontSize: 24, textShadowColor: "#000", textShadowRadius: 4 },
  live: { color: colors.live, fontWeight: "800" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyT: { color: colors.text, fontWeight: "700", textAlign: "center", fontSize: 18 },
  hint: { color: colors.muted, marginTop: 8 },
  retry: { marginTop: 16, backgroundColor: colors.primary, borderRadius: 16, paddingHorizontal: 22, paddingVertical: 14 },
  retryT: { color: "#fff", fontWeight: "800" },
  meta: { position: "absolute", left: 16, right: 88 },
  user: { color: "#fff", fontWeight: "800", fontSize: 16, textShadowColor: "#000", textShadowRadius: 4 },
  caption: { color: "#fff", marginTop: 4, fontSize: 14, lineHeight: 19, textShadowColor: "#000", textShadowRadius: 4 },
  actions: { position: "absolute", right: 16, alignItems: "center", gap: 20 },
  act: { alignItems: "center" },
  actIcon: { fontSize: 28, color: "#fff" },
  actN: { color: "#fff", fontSize: 13, marginTop: 3 },
});
export function ErrorBoundary({error}){return(<View style={{flex:1,backgroundColor:"white",padding:40,justifyContent:"center"}}><Text style={{color:"red",fontSize:16}}>{String(error)}</Text></View>)}
