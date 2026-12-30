import { Platform, NativeModules } from "react-native";

export const LANGS = [
  { id: "auto", label: "Auto (téléphone)" },
  { id: "fr", label: "Français" },
  { id: "en", label: "English" },
  { id: "ar", label: "العربية" },
  { id: "ha", label: "Hausa" },
  { id: "es", label: "Español" },
  { id: "pt", label: "Português" },
  { id: "sw", label: "Kiswahili" },
  { id: "hi", label: "हिन्दी" },
  { id: "zh", label: "中文" },
  { id: "de", label: "Deutsch" },
  { id: "dje", label: "Zarma" },
  { id: "bm", label: "Bamanankan" },
  { id: "wo", label: "Wolof" },
  { id: "ff", label: "Fulfulde" },
];

const BASE = {
  home: "Accueil",
  sport: "Sport",
  create: "Créer",
  profile: "Profil",
  explore: "Explorer",
  chat: "Discussion",
  search: "Recherche",
  settings: "Paramètres",
  follow: "Suivre",
  publish: "Publier",
  matches: "Matchs",
  news: "Actus",
  live: "Live",
  notifications: "Notifications",
};

const DICT = {
  fr: { ...BASE },
  en: {
    home: "Home", sport: "Sport", create: "Create", profile: "Profile", explore: "Explore",
    chat: "Chat", search: "Search", settings: "Settings", follow: "Follow", publish: "Publish",
    matches: "Matches", news: "News", live: "Live", notifications: "Notifications",
  },
  ha: {
    home: "Gida", sport: "Wasa", create: "Kirkira", profile: "Bayanan", explore: "Bincike",
    chat: "Hira", search: "Nema", settings: "Saituna", follow: "Bi", publish: "Buga",
    matches: "Wasa", news: "Labarai", live: "Kai tsaye", notifications: "Sanarwa",
  },
  ar: {
    home: "الرئيسية", sport: "رياضة", create: "إنشاء", profile: "الملف", explore: "استكشاف",
    chat: "محادثة", search: "بحث", settings: "إعدادات", follow: "متابعة", publish: "نشر",
    matches: "مباريات", news: "أخبار", live: "مباشر", notifications: "إشعارات",
  },
  es: {
    home: "Inicio", sport: "Deporte", create: "Crear", profile: "Perfil", explore: "Explorar",
    chat: "Chat", search: "Buscar", settings: "Ajustes", follow: "Seguir", publish: "Publicar",
    matches: "Partidos", news: "Noticias", live: "En vivo", notifications: "Notificaciones",
  },
  pt: {
    home: "Início", sport: "Esporte", create: "Criar", profile: "Perfil", explore: "Explorar",
    chat: "Chat", search: "Pesquisar", settings: "Definições", follow: "Seguir", publish: "Publicar",
    matches: "Jogos", news: "Notícias", live: "Ao vivo", notifications: "Notificações",
  },
  sw: {
    home: "Nyumbani", sport: "Michezo", create: "Unda", profile: "Wasifu", explore: "Chunguza",
    chat: "Mazungumzo", search: "Tafuta", settings: "Mipangilio", follow: "Fuata", publish: "Chapisha",
    matches: "Mechi", news: "Habari", live: "Moja kwa moja", notifications: "Arifa",
  },
  zh: {
    home: "首页", sport: "体育", create: "创建", profile: "我的", explore: "发现",
    chat: "聊天", search: "搜索", settings: "设置", follow: "关注", publish: "发布",
    matches: "比赛", news: "新闻", live: "直播", notifications: "通知",
  },
  hi: {
    home: "होम", sport: "खेल", create: "बनाएँ", profile: "प्रोफ़ाइल", explore: "खोजें",
    chat: "चैट", search: "खोज", settings: "सेटिंग्स", follow: "फ़ॉलो", publish: "प्रकाशित",
    matches: "मैच", news: "समाचार", live: "लाइव", notifications: "सूचनाएँ",
  },
  de: {
    home: "Start", sport: "Sport", create: "Erstellen", profile: "Profil", explore: "Entdecken",
    chat: "Chat", search: "Suche", settings: "Einstellungen", follow: "Folgen", publish: "Veröffentlichen",
    matches: "Spiele", news: "News", live: "Live", notifications: "Mitteilungen",
  },
  // langues locales Afrique de l'Ouest (traductions de base)
  dje: { ...BASE, home: "Fuula", sport: "Wasani", create: "Te", follow: "Gana" },
  bm: { ...BASE, home: "So", sport: "Tulon", create: "Da", follow: "Nɔ" },
  wo: { ...BASE, home: "Kër", sport: "Sport", create: "Def", follow: "Topp" },
  ff: { ...BASE, home: "Galle", sport: "Pijirlooji", create: "Mah", follow: "Rew" },
};

function deviceLang() {
  try {
    const loc =
      Platform.OS === "ios"
        ? NativeModules.SettingsManager?.settings?.AppleLocale ||
          NativeModules.SettingsManager?.settings?.AppleLanguages?.[0]
        : NativeModules.I18nManager?.localeIdentifier;
    const code = String(loc || "fr").split(/[-_]/)[0].toLowerCase();
    if (DICT[code]) return code;
  } catch (_) {}
  return "fr";
}

export function resolveLang(lang = "fr") {
  if (lang === "auto") return deviceLang();
  return DICT[lang] ? lang : "fr";
}

export function isRTL(lang = "fr") {
  const l = resolveLang(lang);
  return l === "ar" || l === "ur";
}

export function t(key, lang = "fr") {
  const l = resolveLang(lang);
  return (DICT[l] && DICT[l][key]) || DICT.fr[key] || key;
}
