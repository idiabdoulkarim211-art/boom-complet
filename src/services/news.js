import { API, boomHeaders } from "../config/api";
import { translateWithGemini } from "./gemini";

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    return res;
  } finally {
    clearTimeout(t);
  }
}

function domainOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (_) {
    return "GDELT";
  }
}

/**
 * @returns {Promise<{items: Array, error: string|null}>}
 */
export async function fetchNews({ pageSize = 20, lang = "fr" } = {}) {
  const errors = [];

  // 1. Guardian (primaire)
  const gKey = API.guardian || API.news;
  if (gKey) {
    try {
      const url =
        `https://content.guardianapis.com/search?api-key=${gKey}` +
        `&show-fields=trailText,thumbnail,bodyText&page-size=${pageSize}&order-by=newest`;
      const res = await fetchWithTimeout(url);
      if (res.ok) {
        const json = await res.json();
        const results = json?.response?.results || [];
        if (results.length > 0) {
          return {
            items: results.slice(0, pageSize).map((r, i) => ({
              id: r.id || `guardian-${i}`,
              title: r.webTitle || "",
              summary: r.fields?.trailText || "",
              body: r.fields?.bodyText || r.fields?.trailText || "",
              image: r.fields?.thumbnail || null,
              url: r.webUrl || "",
              source: "The Guardian",
              date: r.webPublicationDate || "",
            })),
            error: null,
          };
        }
      } else {
        errors.push("Guardian HTTP " + res.status);
      }
    } catch (e) {
      errors.push(e?.message || "Guardian fail");
    }
  }


  // 1. Currents / News key (single key - try Currents first)
  if (API.news) {
    try {
      const url = `https://api.currentsapi.services/v1/latest-news?apiKey=${API.news}&language=${lang}&page_size=${pageSize}`;
      const res = await fetchWithTimeout(url);
      if (res.ok) {
        const json = await res.json();
        const results = json?.news || [];
        if (results.length > 0) {
          return {
            items: results.slice(0, pageSize).map((r, i) => ({
              id: r.id || `news-${i}`,
              title: r.title || "",
              summary: r.description || "",
              body: r.description || "",
              image: r.image && r.image !== "None" ? r.image : null,
              url: r.url || "",
              source: r.author || "News",
              date: r.published || "",
            })),
            error: null,
          };
        }
      } else {
        errors.push("Currents HTTP " + res.status);
      }
    } catch (e) {
      errors.push(e?.message || "Currents fail");
    }
  }

  // 2. GDELT secours
  try {
    const url =
      `https://api.gdeltproject.org/api/v2/doc/doc?query=(sport OR africa OR world OR football)` +
      `&mode=ArtList&maxrecords=${pageSize}&format=json&sort=datedesc`;
    const res = await fetchWithTimeout(url);
    if (res.ok) {
      const json = await res.json();
      const results = json?.articles || [];
      if (results.length) {
        return {
          items: results.map((r, i) => ({
            id: r.url || `gdelt-${i}`,
            title: r.title || "",
            summary: "",
            body: "",
            image: r.socialimage || null,
            url: r.url || "",
            source: domainOf(r.url),
            date: r.seendate || "",
          })),
          error: null,
        };
      }
    }
  } catch (e) {
    errors.push(e?.message || "GDELT fail");
  }

  if (!API.guardian && !API.news) {
    return { items: [], error: "Clé actus manquante" };
  }
  return {
    items: [],
    error: "Impossible de charger les actus, vérifie ta connexion",
  };
}

/** Translate long text — Gemini only (fallback = original text) */
export async function translateText(text, targetLang = "fr") {
  if (!text || !String(text).trim()) return text;
  try {
    return await translateWithGemini(text, targetLang);
  } catch (_) {
    return text;
  }
}
