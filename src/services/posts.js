import { supabase } from "../lib/supabase";

function extFromUri(uri, kind = "image") {
  const clean = String(uri || "").split("?")[0].toLowerCase();
  if (clean.endsWith(".png")) return { ext: "png", contentType: "image/png" };
  if (clean.endsWith(".heic")) return { ext: "heic", contentType: "image/heic" };
  if (clean.endsWith(".mov")) return { ext: "mov", contentType: "video/quicktime" };
  if (clean.endsWith(".mp4")) return { ext: "mp4", contentType: "video/mp4" };
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return { ext: "jpg", contentType: "image/jpeg" };
  if (kind === "video") return { ext: "mp4", contentType: "video/mp4" };
  return { ext: "jpg", contentType: "image/jpeg" };
}

export async function uploadMedia(uri, userId, kind = "image") {
  if (!uri) throw new Error("Fichier manquant");
  if (!userId) throw new Error("Utilisateur manquant");

  const { ext, contentType } = extFromUri(uri, kind);
  const rand = Math.random().toString(36).slice(2, 10);
  const path = `${userId}/${Date.now()}_${rand}.${ext}`;

  // Upload via blob (plus léger que base64)
  const res = await fetch(uri);
  const blob = await res.blob();

  const { error } = await supabase.storage.from("media").upload(path, blob, {
    contentType,
    upsert: false,
  });
  if (error) throw new Error(error.message || "Upload impossible");

  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return data.publicUrl;
}

export async function createPost({ userId, mediaUrl, mediaType, caption }) {
  if (!userId) throw new Error("Utilisateur manquant");
  if (!mediaUrl) throw new Error("Média manquant");
  const cap = String(caption || "").slice(0, 500);
  if ((caption || "").length > 500) throw new Error("Légende trop longue (max 500)");

  const { data, error } = await supabase
    .from("posts")
    .insert({
      user_id: userId,
      media_url: mediaUrl,
      media_type: mediaType || "image",
      caption: cap,
    })
    .select()
    .single();

  if (error) throw new Error(error.message || "Publication impossible");
  return data;
}

/**
 * @returns {Promise<{items: Array, error: string|null}>}
 */
export async function fetchFeed(limit = 20, offset = 0) {
  try {
    const { data, error } = await supabase
      .from("posts")
      .select("*, profiles(username, avatar_url, full_name)")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return { items: data || [], error: null };
  } catch (_) {
    return {
      items: [],
      error: "Impossible de charger les vidéos, vérifie ta connexion",
    };
  }
}
