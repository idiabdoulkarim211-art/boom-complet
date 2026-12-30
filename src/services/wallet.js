import { supabase } from "../lib/supabase";

/** Jour civil Africa/Niamey YYYY-MM-DD */
function niameyDay() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Niamey",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch (_) {
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * Compte une vue réelle et crédite le créateur côté Supabase.
 *
 * Règles propriétaire :
 * - 1000 vues = 200 FCFA → 0.2 FCFA / vue (réglable via app_settings.view_reward_fcfa)
 * - Pas de gain sur sa propre vidéo
 * - 1 personne = 1 vue max par vidéo par jour (Niamey)
 * - À appeler seulement après 3 secondes de regard (géré par l'écran)
 */
export async function recordView(postId, creatorId) {
  if (!postId) return { ok: false, reason: "no_post" };

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, reason: "no_user" };

    // Anti-triche : pas de gain sur sa propre vidéo
    if (creatorId && user.id === creatorId) {
      return { ok: false, reason: "own_video" };
    }

    const day = niameyDay();

    // 1 vue / personne / vidéo / jour
    const { error: vErr } = await supabase.from("post_views").insert({
      post_id: postId,
      viewer_id: user.id,
      view_date: day,
    });

    if (vErr) {
      if (vErr.code === "23505") return { ok: false, reason: "already_viewed_today" };
      if (vErr.code === "42P01") return { ok: false, reason: "no_table" };
      // colonne view_date absente → essai sans (ancien schéma)
      if (String(vErr.message || "").includes("view_date")) {
        const { error: e2 } = await supabase.from("post_views").insert({
          post_id: postId,
          viewer_id: user.id,
        });
        if (e2) {
          if (e2.code === "23505") return { ok: false, reason: "already_viewed" };
          return { ok: false, reason: e2.message };
        }
      } else {
        return { ok: false, reason: vErr.message };
      }
    }

    if (!creatorId) return { ok: true, credited: false };

    // Prix réglable : app_settings.view_reward_fcfa (défaut 0.2 = 200 FCFA / 1000 vues)
    let reward = 0.2;
    try {
      const { data: s } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "view_reward_fcfa")
        .maybeSingle();
      if (s?.value != null && s.value !== "") {
        const n = Number(s.value);
        if (!Number.isNaN(n) && n >= 0) reward = n;
      }
    } catch (_) {}

    if (reward <= 0) return { ok: true, credited: false };

    // Essaye RPC serveur (si installée) — plus sûr
    try {
      const { data: rpc, error: rpcErr } = await supabase.rpc("credit_creator_view", {
        p_creator_id: creatorId,
        p_amount: reward,
      });
      if (!rpcErr) {
        return { ok: true, credited: true, amount: reward, via: "rpc" };
      }
    } catch (_) {}

    // Fallback client : upsert wallet créateur
    const { data: w } = await supabase
      .from("wallet")
      .select("balance, total_earned")
      .eq("user_id", creatorId)
      .maybeSingle();

    if (w) {
      const { error: uErr } = await supabase
        .from("wallet")
        .update({
          balance: Number(w.balance || 0) + reward,
          total_earned: Number(w.total_earned || 0) + reward,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", creatorId);
      if (uErr) return { ok: false, reason: uErr.message };
    } else {
      const { error: iErr } = await supabase.from("wallet").insert({
        user_id: creatorId,
        balance: reward,
        total_earned: reward,
      });
      if (iErr) return { ok: false, reason: iErr.message };
    }

    return { ok: true, credited: true, amount: reward, via: "client" };
  } catch (e) {
    return { ok: false, reason: e?.message || "error" };
  }
}
