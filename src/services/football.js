import { API, boomHeaders } from "../config/api";

const BASE = "https://v3.football.api-sports.io";

async function fd(path, timeoutMs = 12000) {
  if (!API.football) {
    const err = new Error("NO_KEY");
    err.code = "NO_KEY";
    throw err;
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: boomHeaders({ "x-apisports-key": API.football }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const err = new Error("NETWORK");
      err.code = "NETWORK";
      throw err;
    }
    return await res.json();
  } catch (e) {
    if (e.name === "AbortError") {
      const err = new Error("TIMEOUT");
      err.code = "NETWORK";
      throw err;
    }
    if (e.code) throw e;
    const err = new Error("NETWORK");
    err.code = "NETWORK";
    throw err;
  } finally {
    clearTimeout(t);
  }
}

function formatNiamey(isoDate) {
  try {
    const d = new Date(isoDate);
    const fmt = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Africa/Niamey",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    return fmt.format(d);
  } catch (_) {
    return (isoDate || "").slice(11, 16) || "";
  }
}

function mapStatus(short) {
  if (["1H", "2H", "HT", "ET", "BT", "P", "LIVE"].includes(short)) return "LIVE";
  if (["FT", "AET", "PEN"].includes(short)) return "FT";
  if (["CANC"].includes(short)) return "CANC";
  if (["SUSP", "INT"].includes(short)) return "SUSP";
  if (["PST"].includes(short)) return "PST";
  if (["NS"].includes(short)) return "NS";
  return "SCHEDULED";
}

export async function fetchMatches({ date = null, league = null, season = null } = {}) {
  const d = date || new Date().toISOString().slice(0, 10);
  let path = `/fixtures?date=${d}`;
  if (league) {
    path += `&league=${league}`;
    if (season) path += `&season=${season}`;
  }
  const data = await fd(path);
  const list = data?.response || [];
  return list.map((m) => {
    const f = m.fixture || {};
    const teams = m.teams || {};
    const goals = m.goals || {};
    const leagueInfo = m.league || {};
    const status = mapStatus(f.status?.short || "");
    return {
      id: String(f.id || ""),
      league: leagueInfo.name || "",
      country: leagueInfo.country || "",
      home: teams.home?.name || "",
      away: teams.away?.name || "",
      hs: goals.home,
      as: goals.away,
      status,
      time: status === "LIVE"
        ? (f.status?.elapsed != null ? `${f.status.elapsed}'` : "LIVE")
        : formatNiamey(f.date),
      homeId: teams.home?.id ?? null, awayId: teams.away?.id ?? null, logoH: teams.home?.logo || "",
      logoA: teams.away?.logo || "",
      logo: leagueInfo.logo || "",
    };
  });
}

export async function fetchStandings(leagueId) {
  if (!leagueId) {
    const err = new Error("Choisis une ligue");
    err.code = "NO_LEAGUE";
    throw err;
  }
  const season = new Date().getFullYear();
  const data = await fd(`/standings?league=${leagueId}&season=${season}`);
  const table = data?.response?.[0]?.league?.standings?.[0] || [];
  return table.map((r) => ({
    id: String(r.team?.id || r.rank),
    team: r.team?.name || "",
    pts: r.points,
    j: r.all?.played,
    pos: r.rank,
    logo: r.team?.logo || "",
  }));
}

export async function fetchScorers(leagueId) {
  if (!leagueId) {
    const err = new Error("Choisis une ligue");
    err.code = "NO_LEAGUE";
    throw err;
  }
  const season = new Date().getFullYear();
  const data = await fd(`/players/topscorers?league=${leagueId}&season=${season}`);
  const list = data?.response || [];
  return list.map((s, i) => {
    const stats = (s.statistics || []).find((st) => String(st.league?.id) === String(leagueId)) || s.statistics?.[0];
    return {
      id: String(s.player?.id || i),
      name: s.player?.name || "",
      team: stats?.team?.name || "",
      goals: stats?.goals?.total ?? 0,
    };
  });
}

export function hasFootballKey() {
  return !!API.football;
}

export async function fetchTeamNext(teamId) {
  if (!teamId) {
    const err = new Error("Aucune équipe");
    err.code = "NO_TEAM";
    throw err;
  }
  const now = new Date(Date.now() + 3600000);
  const from = now.toISOString().slice(0, 10);
  const to = new Date(now.getTime() + 180 * 86400000).toISOString().slice(0, 10);
  const data = await fd(`/fixtures?team=${teamId}&from=${from}&to=${to}`);
  const list = data?.response || [];
  return list.map((m) => {
    const f = m.fixture || {};
    const teams = m.teams || {};
    const goals = m.goals || {};
    const leagueInfo = m.league || {};
    const status = mapStatus(f.status?.short || "");
    return {
      id: String(f.id || ""),
      league: leagueInfo.name || "",
      country: leagueInfo.country || "",
      home: teams.home?.name || "",
      away: teams.away?.name || "",
      homeId: teams.home?.id ?? null,
      awayId: teams.away?.id ?? null,
      hs: goals.home,
      as: goals.away,
      status,
      time: status === "LIVE" ? (f.status?.elapsed != null ? `${f.status.elapsed}'` : "LIVE") : formatNiamey(f.date),
      logoH: teams.home?.logo || "",
      logoA: teams.away?.logo || "",
      logo: leagueInfo.logo || "",
      date: f.date || "",
    };
  });
}
