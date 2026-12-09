<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { library } from '../stores/library.js'
import { getMovie, getTv, getSeason, hasTmdbToken } from '../api/tmdb.js'
import SetupNotice from '../components/SetupNotice.vue'
import { getAnime } from '../api/anilist.js'
import { watchPath, episodeLabel } from '../lib/links.js'
import ServerPicker from '../components/ServerPicker.vue'
import { serverFor } from '../lib/servers.js'
import { serverPref } from '../stores/server.js'

const ANIME_CHUNK = 100

const route = useRoute()
const type = route.meta.type
const id = Number(route.params.id)

const item = ref(null)
const needsToken = type !== 'anime' && !hasTmdbToken()
const loading = ref(!needsToken)
const error = ref('')
const showFullOverview = ref(false)

const saved = computed(() => library.getProgress(type, id))
const inList = computed(() => library.inList(type, id))
const server = computed(() => serverFor(serverPref.state.current, type))

// TV seasons
const regularSeasons = computed(() =>
  (item.value?.seasons || []).filter((s) => s.season_number > 0 && s.episode_count > 0),
)
const season = ref(null)
const episodes = ref([])
const episodesLoading = ref(false)
const episodesError = ref('')

// Anime episode ranges (long shows can have 1000+ episodes)
const chunk = ref(0)
const chunks = computed(() => {
  const count = item.value?.episodeCount || 0
  const list = []
  for (let from = 1; from <= count; from += ANIME_CHUNK) list.push({ from, to: Math.min(count, from + ANIME_CHUNK - 1) })
  return list
})
const animeEpisodes = computed(() => {
  const range = chunks.value[chunk.value]
  if (!range) return []
  return Array.from({ length: range.to - range.from + 1 }, (_, i) => range.from + i)
})

const loader = { movie: getMovie, tv: getTv, anime: getAnime }[type]
if (!needsToken) loader(id)
  .then((data) => {
    item.value = data
    if (type === 'tv') {
      const savedSeason = saved.value?.season
      const match = regularSeasons.value.find((s) => s.season_number === savedSeason)
      season.value = (match || regularSeasons.value[0])?.season_number ?? null
    }
    if (type === 'anime' && saved.value?.episode) {
      chunk.value = Math.floor((saved.value.episode - 1) / ANIME_CHUNK)
    }
  })
  .catch((err) => { error.value = err.message || 'Could not load this title.' })
  .finally(() => { loading.value = false })

watch(season, async (n) => {
  if (n == null) return
  episodesLoading.value = true
  episodesError.value = ''
  try {
    const list = await getSeason(id, n)
    if (season.value === n) episodes.value = list
  } catch (err) {
    episodesError.value = err.message || 'Could not load episodes.'
  } finally {
    episodesLoading.value = false
  }
})

const play = computed(() => {
  if (saved.value) {
    const label = episodeLabel(saved.value)
    return { to: watchPath(saved.value), label: label ? `Resume ${label}` : 'Resume' }
  }
  if (type === 'tv') {
    const first = regularSeasons.value[0]
    if (!first) return null
    return { to: watchPath({ type, id, season: first.season_number, episode: 1 }), label: 'Play S' + first.season_number + '·E1' }
  }
  if (type === 'anime') {
    if (!item.value?.episodeCount) return null
    return { to: watchPath({ type, id, episode: 1 }), label: 'Play Ep 1' }
  }
  return { to: watchPath({ type, id }), label: 'Play' }
})

function toggleList() {
  const { title, poster, backdrop, year, rating, overview } = item.value
  library.toggleList({ type, id, title, poster, backdrop, year, rating, overview })
}

const isSaved = (s, e) => saved.value && saved.value.episode === e && (type !== 'tv' || saved.value.season === s)

function formatRuntime(min) {
  if (!min) return ''
  const h = Math.floor(min / 60)
  return h ? `${h}h ${min % 60}m` : `${min}m`
}
</script>

<template>
  <div v-if="needsToken" class="container"><h1 class="setup-title">Almost there</h1><SetupNotice /></div>
  <div v-else-if="loading" class="container"><div class="state">Loading…</div></div>
  <div v-else-if="error" class="container"><div class="state error">{{ error }}</div></div>

  <article v-else class="details">
    <div class="hero" :style="item.backdrop ? { backgroundImage: `url(${item.backdrop})` } : {}">
      <div class="hero-inner container">
        <img v-if="item.poster" class="poster" :src="item.poster" :alt="item.title" />
        <div class="info">
          <h1>{{ item.title }}</h1>
          <p class="facts">
            <span v-if="item.year">{{ item.year }}</span>
            <span v-if="item.rating">★ {{ item.rating }}</span>
            <span v-if="item.runtime">{{ formatRuntime(item.runtime) }}</span>
            <span v-if="type === 'tv' && regularSeasons.length">{{ regularSeasons.length }} season{{ regularSeasons.length > 1 ? 's' : '' }}</span>
            <span v-if="type === 'anime' && item.episodeCount">{{ item.episodeCount }} episode{{ item.episodeCount > 1 ? 's' : '' }}</span>
          </p>
          <p v-if="item.genres?.length" class="genres">{{ item.genres.join(' · ') }}</p>
          <p
            :class="['overview', { clamped: !showFullOverview }]"
            :title="showFullOverview ? '' : 'Show full description'"
            @click="showFullOverview = !showFullOverview"
          >{{ item.overview || 'No description available.' }}</p>
          <div class="actions">
            <RouterLink v-if="play" :to="play.to" class="btn btn-primary">▶ {{ play.label }}</RouterLink>
            <span v-else class="state">Not yet released</span>
            <button type="button" class="btn" :aria-pressed="inList" @click="toggleList">
              {{ inList ? '✓ In My List' : '+ My List' }}
            </button>
          </div>
          <ServerPicker class="server-pick" :type="type" :current="server" @pick="serverPref.set" />
        </div>
      </div>
    </div>

    <section v-if="type === 'tv' && regularSeasons.length" class="container">
      <div class="episodes-head">
        <h2 class="section-title">Episodes</h2>
        <select v-model.number="season" aria-label="Season">
          <option v-for="s in regularSeasons" :key="s.season_number" :value="s.season_number">
            {{ s.name || `Season ${s.season_number}` }}
          </option>
        </select>
      </div>
      <div v-if="episodesError" class="state error">{{ episodesError }}</div>
      <div v-else-if="episodesLoading" class="state">Loading episodes…</div>
      <ol v-else class="episodes">
        <li v-for="ep in episodes" :key="ep.episode">
          <component
            :is="ep.aired ? 'RouterLink' : 'div'"
            :to="ep.aired ? watchPath({ type, id, season, episode: ep.episode }) : undefined"
            :class="['episode', { disabled: !ep.aired, current: isSaved(season, ep.episode) }]"
          >
            <div class="still">
              <img v-if="ep.still" :src="ep.still" :alt="ep.name" loading="lazy" />
            </div>
            <div class="ep-text">
              <div class="ep-name">{{ ep.episode }}. {{ ep.name }}</div>
              <div v-if="!ep.aired" class="muted small">{{ ep.airDate ? `Airs ${ep.airDate}` : 'Not yet aired' }}</div>
              <div v-else-if="isSaved(season, ep.episode)" class="small accent">Continue watching</div>
              <p v-if="ep.overview" class="muted small clamp">{{ ep.overview }}</p>
            </div>
          </component>
        </li>
      </ol>
    </section>

    <section v-if="type === 'anime' && item.episodeCount" class="container">
      <div class="episodes-head">
        <h2 class="section-title">Episodes</h2>
        <select v-if="chunks.length > 1" v-model.number="chunk" aria-label="Episode range">
          <option v-for="(c, i) in chunks" :key="c.from" :value="i">{{ c.from }}–{{ c.to }}</option>
        </select>
      </div>
      <div class="anime-eps">
        <RouterLink
          v-for="n in animeEpisodes"
          :key="n"
          :to="watchPath({ type, id, episode: n })"
          :class="['anime-ep', { current: isSaved(null, n) }]"
        >{{ n }}</RouterLink>
      </div>
    </section>
  </article>
</template>

<style scoped>
.hero {
  position: relative;
  background-color: var(--surface);
  background-size: cover;
  background-position: center top;
}
.hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(11, 11, 16, 0.97) 25%, rgba(11, 11, 16, 0.75) 60%, rgba(11, 11, 16, 0.45)),
    linear-gradient(0deg, var(--bg) 0%, transparent 40%);
}
.hero-inner {
  position: relative;
  display: flex;
  gap: 32px;
  padding-top: 48px;
  padding-bottom: 40px;
  align-items: flex-end;
}
.poster { width: 220px; flex-shrink: 0; border-radius: var(--radius); box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6); }
.info { max-width: 720px; }
h1 { font-size: clamp(1.6rem, 4vw, 2.6rem); line-height: 1.15; margin: 0 0 8px; }
.facts { display: flex; flex-wrap: wrap; gap: 6px 16px; color: var(--muted); margin: 0 0 6px; }
.genres { color: var(--muted); margin: 0 0 12px; font-size: 0.95rem; }
.overview { margin: 0 0 20px; color: #d4d4de; cursor: pointer; }
.overview.clamped { display: -webkit-box; -webkit-line-clamp: 5; line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
.setup-title { font-size: 1.4rem; margin: 28px 0 16px; }
.actions { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
.server-pick { margin-top: 14px; }

.episodes-head { display: flex; align-items: center; gap: 16px; }
.episodes-head .section-title { margin-right: auto; }
select {
  margin-top: 20px;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.episodes { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
.episode {
  display: flex;
  gap: 14px;
  padding: 10px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid transparent;
}
a.episode:hover { border-color: var(--accent); }
.episode.current { border-color: var(--accent); }
.episode.disabled { opacity: 0.5; }
.still { width: 160px; aspect-ratio: 16 / 9; flex-shrink: 0; border-radius: 6px; overflow: hidden; background: var(--surface-2); }
.still img { width: 100%; height: 100%; object-fit: cover; }
.ep-text { min-width: 0; }
.ep-name { font-weight: 600; }
.small { font-size: 0.85rem; margin: 2px 0 0; }
.accent { color: var(--accent); }
.clamp { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.anime-eps { display: grid; grid-template-columns: repeat(auto-fill, minmax(56px, 1fr)); gap: 8px; }
.anime-ep {
  display: grid;
  place-items: center;
  padding: 10px 0;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-weight: 600;
}
.anime-ep:hover { border-color: var(--accent); }
.anime-ep.current { background: var(--accent); border-color: var(--accent); color: #fff; }

@media (max-width: 700px) {
  .hero-inner { flex-direction: column; align-items: flex-start; gap: 20px; padding-top: 24px; }
  .poster { width: 140px; }
  .still { width: 112px; }
}
</style>
