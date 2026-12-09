# Backup Servers (web) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vidy / VidRift / Vidora server choice in the web app, remembered, switchable mid-video without losing the place.

**Architecture:** Pure modules in `src/lib` (URL builders, parsers, VidRift resume controller, source picker) tested with Vitest; a small reactive store; one chip component used by Details and Watch; the player iframe component generalized.

**Tech Stack:** Vue 3 `<script setup>`, vue-router (hash), Vitest, Vite.

**Spec:** docs/superpowers/specs/2026-12-09-backup-servers-design.md

## Global Constraints

- Accent `8B5CF6`; VidRift params exactly `brandColor=8B5CF6&hide=lock`; never `download=1`.
- VidRift origin `https://embed.vidrift.net`; resume poll 1 s, max 30 tries; resume only above `MIN_RESUME_SECONDS = 10`.
- Vidora never offered for anime; remembered Vidora → Vidy for anime.
- Storage key `sinehan:server`; unknown/missing value → `vidy`.
- No git here: no commit steps. Verify with `npm test` and `npm run build`.

## Review Focus

- Episode changes inside the player (auto-next) then switching: new server must open the *current* episode, from 0, not the old position.
- VidRift `vidrift:paused` has no duration: the saved duration must not drop to 0 (keep last).
- Switch before any player event: falls back to the saved position for the same episode.
- localStorage blocked/throws: store keeps working in memory.
- Messages from other frames are ignored (`event.source` check stays).

---

### Task 1: VidRift + Vidora modules

**Files:** Create `src/lib/vidrift.js`, `src/lib/vidora.js`; Test `tests/vidrift.test.js`, `tests/vidora.test.js`

**Interfaces — Produces:**
- `VIDRIFT_ORIGIN`, `buildVidRiftUrl({ type, id, season, episode }) → string`
- `parseVidRiftMessage(payload: object) → { event, currentTime, duration, season?, episode? } | null`
  (progress→timeupdate, paused→pause, unpaused→play, ended, episode; timeupdate/pause without `currentTime` → null; `anilist.episode` wins, then no season)
- `createVidRiftResume(resumeAt, send) → { active, tick(): boolean, onMessage(data) }` — `tick` posts get-state, returns false once resumed or after 30 tries; `onMessage` posts `{type:'vidrift:resume', currentTime: floor(resumeAt)}` once on `vidrift:state` with `duration > 0`; inactive (no sends) when `resumeAt <= 10`.
- `buildVidoraUrl({ type, id, season, episode, startAt }) → string`; throws for anime.

- [ ] Write tests (real message shapes from the spec), run, see FAIL (module missing).
- [ ] Implement, run `npm test`, see PASS.

### Task 2: Server list, source picker, message dispatch, store

**Files:** Create `src/lib/servers.js`, `src/stores/server.js`; Test `tests/servers.test.js`

**Interfaces — Consumes:** Task 1 + `buildEmbedUrl`, `parsePlayerMessage` from `vidy.js`.
**Produces:**
- `SERVERS` (`[{key:'vidy',label:'Vidy'},{key:'vidrift',label:'VidRift'},{key:'vidora',label:'Vidora'}]`), `serverChoices(type)`, `serverOf(key) → key` (unknown → `'vidy'`)
- `MIN_RESUME_SECONDS = 10`, `resumePosition(saved, start) → number`
- `playerSource({ server, type, id, season, episode, resumeAt }) → { server, url, resumeAt }` (fallback to vidy when unsupported; vidy gets `progress` + `autoplay`, vidora gets `startAt`, vidrift none)
- `parseServerMessage(raw)` — object with `type` starting `vidrift:` → `parseVidRiftMessage`, else `parsePlayerMessage`
- `createServerPref(storage) → { state: { current }, set(key) }`; `serverPref` singleton on `globalThis.localStorage`

- [ ] Tests incl. Vidora+anime fallback, unknown key, throwing storage. FAIL → implement → PASS.

### Task 3: UI — picker, player, Watch, Details

**Files:** Create `src/components/ServerPicker.vue`; Rename `VidyPlayer.vue` → `PlayerFrame.vue`; Modify `src/views/WatchView.vue`, `src/views/DetailsView.vue`, README.

- `ServerPicker` props `type`, `current`; emits `pick(key)`; chips with `aria-pressed`.
- `PlayerFrame` props `source`, `title`; uses `parseServerMessage`; when `source.server === 'vidrift'` runs `createVidRiftResume` on iframe load (interval 1 s, cleared on unmount); WatchView mounts it with `:key="source.url"`.
- WatchView: `position` = last timed time (reset when the event's episode differs or on ended); `switchServer(key)`: same → nothing; else save current position (if meta + position > 0), `serverPref.set`, new source from `current` episode at `position > 10 ? position : resumePosition(saved, current)`.
- Details: picker under the actions, selected = remembered server or vidy if unsupported.

- [ ] `npm test` and `npm run build` pass; headless check: Details shows chips, Watch switches iframe host and keeps `startAt`/resume.
