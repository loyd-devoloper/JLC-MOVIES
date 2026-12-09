# Backup servers for the web app — design

Date: 2026-12-09 · Status: decided (user: "update mo narin yung web app ko", after the APK 1.2 work; how left to Claude)

## Intent

Same as the APK: vidy.st is the main player, but when it is down the viewer needs a backup
without leaving the app. Bring the APK 1.2 server feature to the Vue web app so both behave
the same. Personal use only (see the APK spec's risk notes).

## Goals

- Three servers: **Vidy** (default), **VidRift**, **Vidora**. The choice is remembered
  (`localStorage` key `sinehan:server`, same key name as the APK).
- Pick the server on the Details page and switch it on the Watch page while watching.
- Switching keeps the place: the new server starts at the last position seen, which is saved first.
- Progress and Continue Watching work on all three (their events feed the same `onPlayerEvent`).

## Non-goals / anti-goals

- No download / offline (VidRift `download=1` stays off).
- No lock and no extra back arrow on the web: the Watch page already has "← Back", and a page
  cannot put a lock over the player's own fullscreen (the iframe owns the screen then). The lock
  stays an APK feature.
- Never an automatic switch: the viewer decides when a server is down.

## Approaches

1. **Server chips on Details + chips in the Watch bar (chosen).** One shared component; on the web
   there is room for all three chips, so one click switches (the APK uses a ⇄ menu only because the
   phone overlay is small).
2. ⇄ menu like the APK — an extra click for no gain on a page with space.
3. Server choice only on Details — switching mid-video would need leaving the Watch page and loses
   the in-memory position.

## Server facts (from the APK spike, verified on the emulator)

- **VidRift** `https://embed.vidrift.net/embed/movie/{tmdb}`, `/embed/tv/{tmdb}/{s}/{e}`,
  `/embed/anilist/{anilistId}/{ep}`, params `brandColor=8B5CF6&hide=lock`. Must be framed (the web app
  already frames). Sends objects: `vidrift:progress` (≈5 s, `currentTime`, `duration`), `vidrift:paused`,
  `vidrift:unpaused`, `vidrift:ended`, `vidrift:episode`; anime carries `anilist.episode`, which wins
  over TMDB's season/episode. No start-time param: after load, post `{type:'vidrift:get-state'}` every
  1 s (max 30) to origin `https://embed.vidrift.net` until a `vidrift:state` with `duration > 0` comes
  back, then post `{type:'vidrift:resume', currentTime}` once.
- **Vidora** `https://vidora.ac/movie/{tmdb}`, `/tv/{tmdb}/{s}/{e}`, params `primaryColor=8B5CF6`,
  `autoplay=true`, `nextbutton=true` (TV), `startAt={floor seconds}`. Sends `PLAYER_EVENT` like vidy
  (already parsed). Anime needs MyAnimeList ids → **not offered for anime**; a remembered Vidora
  falls back to Vidy for anime.

## Design

- `src/lib/vidrift.js`, `src/lib/vidora.js`: URL builders + VidRift message parser + a small
  VidRift resume controller (pure, testable).
- `src/lib/servers.js`: server list, `serverChoices(type)`, `playerSource(...)` with the anime
  fallback, `parseServerMessage(raw)` (VidRift or vidy/Vidora), `resumePosition`.
- `src/stores/server.js`: remembered choice (reactive, like `stores/library.js`).
- `src/components/ServerPicker.vue`: chips; used on Details (sets the preference) and Watch
  (switches now).
- `VidyPlayer.vue` → `PlayerFrame.vue`: parses all servers, runs the VidRift resume; remounted per source.
- `WatchView.vue`: tracks the last position (reset on episode change / ended), saves it before a
  switch, builds the new source from the current episode.

Left to the builder: chip styling (match `.btn`), wording of the small hint under the player.
