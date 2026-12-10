<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import PlayerFrame from '../components/PlayerFrame.vue'
import ServerPicker from '../components/ServerPicker.vue'
import { playerSource, resumePosition } from '../lib/servers.js'
import { createPositionTracker } from '../lib/playback.js'
import { nextTvEpisode, nextAnimeEpisode } from '../lib/episodes.js'
import { episodeLabel, watchPath } from '../lib/links.js'
import { library } from '../stores/library.js'
import { serverPref } from '../stores/server.js'
import { getMovie, getTv, hasTmdbToken } from '../api/tmdb.js'
import { getAnime } from '../api/anilist.js'

const SAVE_EVERY_MS = 5000

const route = useRoute()
const type = route.meta.type
const id = Number(route.params.id)
const start = {
  season: type === 'tv' ? Number(route.params.season) || 1 : undefined,
  episode: type === 'movie' ? undefined : Number(route.params.episode) || 1,
}

// Resume only when the saved position is for this exact episode.
const source = ref(
  playerSource({ server: serverPref.state.current, type, id, ...start, resumeAt: resumePosition(library.getProgress(type, id), start) }),
)
const tracker = createPositionTracker(source.value.resumeAt)

const meta = ref(null)
const metaError = ref('')
const current = reactive({ ...start })
let lastSave = 0

const loader = { movie: getMovie, tv: getTv, anime: getAnime }[type]
if (type !== 'anime' && !hasTmdbToken()) {
  metaError.value = 'No TMDB token yet (see README).'
} else {
  loader(id)
    .then((data) => { meta.value = data })
    .catch((err) => { metaError.value = err.message || 'Could not load details.' })
}

function nextOf(pos) {
  if (!meta.value) return null
  if (type === 'tv') return nextTvEpisode(pos, meta.value.seasons, meta.value.lastAired)
  if (type === 'anime') return nextAnimeEpisode(pos.episode, meta.value.episodeCount)
  return null
}

const next = computed(() => nextOf(current))
const label = computed(() => episodeLabel({ type, ...current }))

function entryAt(currentTime, duration) {
  return {
    type,
    id,
    title: meta.value.title,
    poster: meta.value.poster,
    ...(type === 'tv' ? { season: current.season } : {}),
    ...(type !== 'movie' ? { episode: current.episode } : {}),
    currentTime,
    duration,
  }
}

function onPlayerEvent(e) {
  const moved =
    (type === 'tv' && e.season && e.season !== current.season) ||
    (type !== 'movie' && e.episode && e.episode !== current.episode)
  if (type === 'tv' && e.season) current.season = e.season
  if (type !== 'movie' && e.episode) current.episode = e.episode
  if (!tracker.observe(e, Boolean(moved))) return
  if (!meta.value) return

  // VidRift's pause has no duration: use the last one seen.
  const entry = entryAt(e.currentTime, e.duration || tracker.duration)
  const now = Date.now()

  if (e.event === 'ended') {
    const upcoming = next.value
    library.finish(entry, upcoming)
    // The player auto-advances; follow it in case it doesn't report the new episode.
    if (upcoming) Object.assign(current, upcoming)
    lastSave = now
  } else if (e.event === 'pause' || e.event === 'seeked') {
    library.updateProgress(entry, next.value)
    lastSave = now
  } else if (e.event === 'timeupdate' && now - lastSave >= SAVE_EVERY_MS) {
    library.updateProgress(entry, next.value)
    lastSave = now
  }
}

// Same video on another server, from where the viewer is now (saved first).
function switchServer(key) {
  if (key === source.value.server) return
  if (meta.value && tracker.position > 0) {
    library.updateProgress(entryAt(tracker.position, tracker.duration), next.value)
    lastSave = Date.now()
  }
  serverPref.set(key)
  const at = { season: current.season, episode: current.episode }
  source.value = playerSource({ server: key, type, id, ...at, resumeAt: tracker.resumeAt(library.getProgress(type, id), at) })
}

const resumeLabel = computed(() => {
  const t = source.value.resumeAt
  return t > 0 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : ''
})
</script>

<template>
  <div class="container watch">
    <div class="bar">
      <RouterLink :to="`/${type}/${id}`" class="back">← Back</RouterLink>
      <h1 class="title">
        {{ meta?.title || ' ' }}
        <span v-if="label" class="ep">{{ label }}</span>
      </h1>
      <ServerPicker :type="type" :current="source.server" title="Not playing? Try another server." @pick="switchServer" />
      <RouterLink v-if="next" :to="watchPath({ type, id, ...next })" class="btn next">
        Next: {{ episodeLabel({ type, ...next }) }} →
      </RouterLink>
    </div>

    <PlayerFrame :key="source.url" :source="source" :title="meta?.title || 'Player'" @player-event="onPlayerEvent" />

    <p v-if="metaError" class="state error">{{ metaError }} Progress won't be saved for this title.</p>
    <p v-if="resumeLabel" class="muted hint">Resuming from {{ resumeLabel }}</p>
  </div>
</template>

<style scoped>
.watch { padding-top: 16px; }
.bar { display: flex; align-items: center; gap: 16px; margin-bottom: 14px; flex-wrap: wrap; }
.back { color: var(--muted); font-weight: 600; }
.back:hover { color: var(--text); }
.title { font-size: 1.2rem; margin: 0; flex: 1; min-width: 0; }
.ep { color: var(--accent); margin-left: 8px; font-size: 1rem; }
.next { padding: 8px 14px; font-size: 0.9rem; }
.hint { margin-top: 10px; font-size: 0.9rem; }
.state { margin-top: 12px; }
</style>
