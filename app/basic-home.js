import { useEffect, useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Image } from "react-native";
import { fetchFeed } from "../src/services/posts";
import { useRouter } from "expo-router";

export default function BasicHome() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openPhotos, setOpenPhotos] = useState([]);
  const [offset, setOffset] = useState(0);
  const [moreLoading, setMoreLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetchFeed(20, 0);
      if (r && r.error) { setError("Pas de connexion. Touche Actualiser."); }
      else { setItems((r && r.items) || []); setOffset(20); }
    } catch (e) { setError("Pas de connexion. Touche Actualiser."); }
    setLoading(false);
  }, []);

  const loadMore = useCallback(async () => {
    setMoreLoading(true);
    try {
      const r = await fetchFeed(20, offset);
      if (r && r.items && r.items.length) { setItems((prev) => prev.concat(r.items)); setOffset(offset + 20); }
    } catch (e) {}
    setMoreLoading(false);
  }, [offset]);

  useEffect(() => { load(); }, [load]);

  function togglePhoto(id) {
    setOpenPhotos((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : prev.concat([id]));
  }

  function row(p) {
    const id = p.id;
    const media = p.media_url || p.mediaUrl || p.image_url || p.image || null;
    const type = String(p.media_type || p.mediaType || "").toLowerCase();
    const isVideo = type.includes("video") || (!!media && /\.(mp4|mov|webm)(\?|$)/i.test(media));
    const caption = p.caption || p.text || p.content || "";
    const author = (p.profiles && (p.profiles.full_name || p.profiles.username)) || "Utilisateur";
    const date = p.created_at ? new Date(p.created_at).toLocaleDateString("fr-FR") : "";
    const open = openPhotos.includes(id);
    return (
      <View key={id} style={s.card}>
        <View style={s.head}>
          <View style={s.avatar}><Text style={s.avatarText}>{author.slice(0, 1).toUpperCase()}</Text></View>
          <View>
            <Text style={s.author}>{author}</Text>
            {!!date && <Text style={s.date}>{date}</Text>}
          </View>
        </View>
        {!!caption && <Text style={s.caption}>{caption}</Text>}
        <TouchableOpacity style={s.commentBtn} onPress={() => router.push({ pathname: "/basic-comments", params: { postId: String(id) } })}><Text style={s.commentText}>Commentaires</Text></TouchableOpacity>
        {!!media && !isVideo && !open && (
          <TouchableOpacity style={s.photoBtn} onPress={() => togglePhoto(id)}>
            <Text style={s.photoBtnText}>Toucher pour voir la photo</Text>
          </TouchableOpacity>
        )}
        {!!media && !isVideo && open && (
          <View>
            <Image source={{ uri: media }} style={s.photo} resizeMode="cover" />
            <TouchableOpacity onPress={() => togglePhoto(id)}><Text style={s.closePhoto}>Cacher la photo</Text></TouchableOpacity>
          </View>
        )}
        {!!media && isVideo && <Text style={s.videoNote}>Vidéo : pas en basic, ouvre Boom normal pour regarder.</Text>}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={s.container}>
      <Text style={s.title}>Accueil Basic</Text>
      <Text style={s.sub}>Le texte d'abord. La photo seulement quand tu touches.</Text>
      <TouchableOpacity style={s.button} onPress={load} disabled={loading}>
        <Text style={s.buttonText}>{loading ? "Chargement..." : "Actualiser"}</Text>
      </TouchableOpacity>
      {loading && <ActivityIndicator size="large" color="#FF7A00" style={s.loader} />}
      {!!error && <Text style={s.error}>{error}</Text>}
      {!loading && !error && items.length === 0 && <Text style={s.empty}>Aucune publication pour le moment.</Text>}
      {items.map(row)}
      {!loading && items.length > 0 && (
        <TouchableOpacity style={s.moreBtn} onPress={loadMore} disabled={moreLoading}>
          <Text style={s.moreText}>{moreLoading ? "Chargement..." : "Voir plus de publications"}</Text>
        </TouchableOpacity>
      )}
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
  empty: { fontSize: 20, color: "#333", marginTop: 16 },
  card: { borderWidth: 2, borderColor: "#ddd", borderRadius: 12, padding: 16, marginBottom: 14, backgroundColor: "#fff" },
  head: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#FF7A00", alignItems: "center", justifyContent: "center", marginRight: 12 },
  avatarText: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  author: { fontSize: 21, fontWeight: "bold", color: "#111" },
  date: { fontSize: 16, color: "#777" },
  caption: { fontSize: 20, color: "#111", lineHeight: 28, marginBottom: 10 },
  photoBtn: { borderWidth: 2, borderColor: "#FF7A00", borderRadius: 12, paddingVertical: 16, alignItems: "center", marginTop: 6 },
  photoBtnText: { fontSize: 20, fontWeight: "bold", color: "#FF7A00" },
  photo: { width: "100%", height: 280, borderRadius: 12, marginTop: 8, backgroundColor: "#eee" },
  closePhoto: { fontSize: 18, color: "#FF7A00", fontWeight: "bold", marginTop: 10, textAlign: "center" },
  videoNote: { fontSize: 18, color: "#666", marginTop: 8 },
  commentBtn: { borderWidth: 2, borderColor: "#ddd", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 4, marginBottom: 10 },
  commentText: { fontSize: 20, fontWeight: "bold", color: "#111" },
  moreBtn: { borderWidth: 2, borderColor: "#FF7A00", borderRadius: 12, paddingVertical: 16, alignItems: "center", marginTop: 6, marginBottom: 20 },
  moreText: { fontSize: 20, fontWeight: "bold", color: "#FF7A00" }
});
