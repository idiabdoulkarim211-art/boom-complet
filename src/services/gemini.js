import { API, boomHeaders } from "../config/api";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";

async function callGemini(prompt, timeoutMs = 20000) {
  if (!API.gemini) return { text: null, error: "no_key" };
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${GEMINI_URL}?key=${API.gemini}`, {
      method: "POST",
      headers: boomHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { text: null, error: `http_${res.status}` };
    }
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    return { text, error: text ? null : "empty" };
  } catch (e) {
    return { text: null, error: e?.name === "AbortError" ? "timeout" : "network" };
  } finally {
    clearTimeout(t);
  }
}

/**
 * Traduit un texte. Si échec ou pas de clé → texte original (jamais de crash).
 */
export async function translateWithGemini(text, targetLang = "fr") {
  if (!text || !String(text).trim()) return text;
  const lang = targetLang === "auto" ? "fr" : targetLang;
  if (lang === "en") return text;

  const chunks = [];
  const s = String(text);
  const size = 3500;
  for (let i = 0; i < s.length; i += size) chunks.push(s.slice(i, i + size));

  const out = [];
  for (const chunk of chunks) {
    const prompt = `Traduis ce texte en ${lang}. Renvoie seulement la traduction.\n\n${chunk}`;
    const { text: translated } = await callGemini(prompt);
    out.push(translated || chunk);
  }
  return out.join("");
}

/**
 * Réponse IA libre (chat, légendes, etc.). Échec → message clair.
 */
export async function askGemini(userPrompt) {
  if (!API.gemini) {
    return { text: null, error: "Gemini non configuré. Ajoute EXPO_PUBLIC_GEMINI_API_KEY." };
  }
  const { text, error } = await callGemini(String(userPrompt), 25000);
  if (!text) {
    return {
      text: null,
      error:
        error === "timeout"
          ? "Gemini trop lent, réessaie."
          : "Gemini indisponible pour le moment.",
    };
  }
  return { text, error: null };
}

export function hasGemini() {
  return !!API.gemini;
}
