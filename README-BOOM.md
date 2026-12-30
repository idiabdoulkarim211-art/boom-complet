# BOOM — React Native (Expo) SDK 52

## Les 11 clés (fichier `.env`, jamais dans Git)

| Clé | À quoi elle sert |
|-----|------------------|
| `EXPO_PUBLIC_SUPABASE_URL` | Adresse de ta base Supabase (login, posts, wallet…) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Clé publique Supabase (côté app) |
| `EXPO_PUBLIC_ADMOB_APP_ID` | Identifiant application AdMob |
| `EXPO_PUBLIC_ADMOB_BANNER` | Pub banner en bas des écrans |
| `EXPO_PUBLIC_ADMOB_REWARDED` | Pub récompensée (créateurs / gains) |
| `EXPO_PUBLIC_ADMOB_INTERSTITIAL` | Pub plein écran (optionnel) |
| `EXPO_PUBLIC_GUARDIAN_API_KEY` | Actus principales (The Guardian) |
| `EXPO_PUBLIC_FOOTBALL_API_KEY` | Matchs, scores, classements (API-Sports) |
| `EXPO_PUBLIC_GEMINI_API_KEY` | Traduction + Boom AI (`gemini-flash-latest`) |
| `EXPO_PUBLIC_APP_ID` | Identifiant app BOOM (en-têtes X-Boom-App-Id) |
| `EXPO_PUBLIC_EXTRA_SECRET` | Secret client léger (en-tête X-Boom-Client) |

**GDELT** (actus de secours) n’a pas besoin de clé.

## Où c’est branché
- Supabase → `src/lib/supabase.js` + `src/config/api.js`
- AdMob → `src/services/admob.js` + `src/components/AdBanner.js`
- Guardian / GDELT → `src/services/news.js`
- Football → `src/services/football.js` + `sports.js`
- Gemini → `src/services/gemini.js`
- APP_ID / EXTRA_SECRET → `boomHeaders()` dans `src/config/api.js` (Football, Gemini…)

## Build
GitHub Actions `.github/workflows/build.yml` lit les **Secrets** avec les mêmes noms.

## Version
3.2.0
