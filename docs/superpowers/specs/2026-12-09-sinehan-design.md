# Sinehan — personal movie/TV/anime web app (design)

Date: 2026-12-09 · Status: approved by user ("tuloy")

## Intent
A personal web app (one user, no accounts) to browse, search and watch movies,
TV shows and anime. Playback uses the vidy.st embed player; vidy.st has no
catalog API, so metadata comes from TMDB (movies/TV) and AniList (anime).

## Goals
- Home: trending movies, trending TV, trending anime, Continue Watching, My List.
- Search with tabs: Movies | TV | Anime; poster grid results.
- Details page: backdrop, title, year, rating, overview, Play, add/remove My List.
  TV: season picker + episode list. Anime: episode list.
- Watch page: full-width vidy.st iframe; resumes from saved progress.
- Continue Watching + My List persisted in localStorage.
- Dark theme, responsive (works on phone).

## Non-goals
- Accounts, sync across devices, backend server, public hosting.
- Hiding the TMDB token (acceptable: personal use only).

## Constraints
- vidy.st routes: `/movie/{tmdbId}`, `/tv/{tmdbId}/{season}/{episode}`,
  `/anime/{anilistId}/{episode}`; params `color` (hex, no #), `progress` (sec),
  `autoplay`, `nextEpisode`, `episodeSelector`, `autoplayNextEpisode`.
  iframe `allow="encrypted-media; autoplay *; fullscreen *"`.
- Player posts JSON strings to parent: `PLAYER_EVENT` (event timeupdate/play/
  pause/ended, currentTime, duration, …) and `MEDIA_DATA`. Exact nesting not
  fully documented → parser accepts both `{event,…}` and `{type, data:{event,…}}`.
- TMDB v3 with "API Read Access Token" (Bearer) from `.env` (`VITE_TMDB_TOKEN`).
- AniList GraphQL `https://graphql.anilist.co`, no key.

## Approaches
1. **Vite + Vue 3 SPA, browser calls TMDB directly** — chosen. Simplest; token
   exposure is fine for a personal app.
2. Nuxt with server proxy — hides token but needs an always-on Node server.
   Overkill for personal use.
3. Single HTML + Vue CDN — no build step, but poor structure as pages grow.

## Decided
- Vite + Vue 3 + Vue Router; plain JavaScript; plain CSS (no UI framework).
- Movies, TV and anime all included.
- Continue Watching + My List in localStorage; no login.

## Builder's calls (made by Claude)
- App name "Sinehan"; accent color violet `8B5CF6` (also passed to player).
- Hash-mode router + Vite `base: './'` so `dist/` works under any path
  (e.g. Apache at /var/www/movies/dist) without rewrite rules.
- Progress saved at most every 5s; entry dropped from Continue Watching when
  `ended` or ≥95% watched. For TV/anime, an `ended` advances the saved entry to
  the next episode when one exists.
- If the player reports a different season/episode (its own picker/auto-next),
  the saved entry follows it.
- Missing token → friendly setup screen instead of broken pages.
- Vitest unit tests for pure logic (embed URL builder, message parser,
  progress store, anime episode count).
