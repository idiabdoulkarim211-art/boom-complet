import { API, boomHeaders } from "../config/api";
import { fetchMatches, fetchStandings, fetchTeamNext, hasFootballKey } from "./football";

function niameyDateOffset(offsetDays = 0) {
  try {
    const now = new Date();
    // approximate: format in Niamey then parse
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Niamey",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    const base = new Date(`${y}-${m}-${d}T12:00:00Z`);
    base.setUTCDate(base.getUTCDate() + offsetDays);
    return base.toISOString().slice(0, 10);
  } catch (_) {
    const base = new Date();
    base.setDate(base.getDate() + offsetDays);
    return base.toISOString().slice(0, 10);
  }
}

/**
 * @returns {Promise<{items: Array, error: string|null}>}
 */
export async function fetchDay(day) {
  if (!hasFootballKey()) {
    return { items: [], error: "Matchs pas encore branchés (clé manquante)" };
  }
  try {
    let offset = 0;
    if (day === "yesterday") offset = -1;
    if (day === "tomorrow") offset = 1;
    if (typeof day === "number" && isFinite(day)) offset = Math.max(-90, Math.min(180, Math.trunc(day)));
    const date = niameyDateOffset(offset);
    const items = await fetchMatches({ date });
    return { items: items || [], error: null };
  } catch (e) {
    if (e?.code === "NO_KEY") {
      return { items: [], error: "Matchs pas encore branchés (clé manquante)" };
    }
    return { items: [], error: "Impossible de charger les matchs, vérifie ta connexion" };
  }
}

export async function getMatchDetail(id) {
  if (!id) return { item: null, error: "Match introuvable" };
  if (!hasFootballKey()) return { item: null, error: "Matchs pas encore branchés" };
  try {
    if (!API.football) return { item: null, error: "Matchs pas encore branchés" };
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch(`https://v3.football.api-sports.io/fixtures?id=${id}`, {
      headers: boomHeaders({ "x-apisports-key": API.football }),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    if (!res.ok) return { item: null, error: "Match introuvable" };
    const json = await res.json();
    const m = json?.response?.[0];
    if (!m) return { item: null, error: "Match introuvable" };
    const f = m.fixture || {};
    const teams = m.teams || {};
    const goals = m.goals || {};
    return {
      item: {
        id: String(f.id || id),
        league: m.league?.name || "",
        home: teams.home?.name || "",
        away: teams.away?.name || "",
        logoH: teams.home?.logo || "",
        logoA: teams.away?.logo || "",
        hs: goals.home,
        as: goals.away,
        status: f.status?.short || "NS",
        date: f.date || "",
        events: m.events || [],
        stats: m.statistics || [],
        h2h: [],
      },
      error: null,
    };
  } catch (_) {
    return { item: null, error: "Impossible de charger le match" };
  }
}

export async function getStandings(code) {
  if (!code) return { items: [], error: "Choisis une ligue" };
  if (!hasFootballKey()) return { items: [], error: "Classement pas encore branché" };
  try {
    const items = await fetchStandings(code);
    return { items: items || [], error: null };
  } catch (e) {
    return { items: [], error: e?.message || "Impossible de charger le classement" };
  }
}

export { hasFootballKey };

export { fetchTeamNext };
