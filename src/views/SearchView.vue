<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRoute } from 'vue-router'
import MediaGrid from '../components/MediaGrid.vue'
import SetupNotice from '../components/SetupNotice.vue'
import { hasTmdbToken, browseTmdb, searchTmdb, getGenres } from '../api/tmdb.js'
import { browseAnime, searchAnime, getAnimeGenres } from '../api/anilist.js'
import { mergeCards } from '../lib/cards.js'

const TYPES = [
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'TV Shows' },
  { value: 'anime', label: 'Anime' },
]

const route = useRoute()
const type = computed(() => (TYPES.some((t) => t.value === route.query.type) ? route.query.type : 'movie'))
const typeLabel = computed(() => TYPES.find((t) => t.value === type.value).label)
const query = computed(() => (typeof route.query.q === 'string' ? route.query.q.trim() : ''))
const genre = computed(() => (typeof route.query.genre === 'string' && !query.value ? route.query.genre : ''))
const needsToken = computed(() => type.value !== 'anime' && !hasTmdbToken())

const genres = ref([])
const chipsNav = ref(null)
const genreName = computed(() => genres.value.find((g) => String(g.id) === genre.value)?.name || '')

const cards = ref([])
const page = ref(0)
const hasMore = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const error = ref('')
const moreError = ref('')

function fetchPage(n) {
  if (type.value === 'anime') {
    return query.value ? searchAnime(query.value, n) : browseAnime({ genre: genre.value, page: n })
  }
  return query.value ? searchTmdb(type.value, query.value, n) : browseTmdb(type.value, { genre: genre.value, page: n })
}

async function loadFirst() {
  if (needsToken.value) return
  loading.value = true
  try {
    const result = await fetchPage(1)
    cards.value = mergeCards([], result.cards)
    page.value = result.page
    hasMore.value = result.hasMore
  } catch (err) {
    error.value = err.message || 'Could not load titles.'
  } finally {
    loading.value = false
  }
}

async function loadMore() {
  loadingMore.value = true
  moreError.value = ''
  try {
    const result = await fetchPage(page.value + 1)
    cards.value = mergeCards(cards.value, result.cards)
    page.value = result.page
    hasMore.value = result.hasMore
  } catch (err) {
    moreError.value = err.message || 'Could not load more.'
  } finally {
    loadingMore.value = false
  }
}

if (!needsToken.value) {
  const loadGenres = type.value === 'anime' ? getAnimeGenres() : getGenres(type.value)
  loadGenres
    .then(async (list) => {
      genres.value = list
      await nextTick()
      // On narrow screens the chosen genre can sit off-screen; bring it into view.
      const active = chipsNav.value?.querySelector('.chip.active')
      if (active && chipsNav.value) {
        chipsNav.value.scrollLeft = active.offsetLeft - chipsNav.value.clientWidth / 2 + active.offsetWidth / 2
      }
    })
    .catch(() => { /* chips are optional */ })
}
loadFirst()

const heading = computed(() => {
  if (query.value) return `Results for “${query.value}”`
  if (genre.value) return `${genreName.value || genre.value} ${typeLabel.value}`
  return `Trending ${typeLabel.value}`
})
const chipLink = (id) => ({ path: '/search', query: { type: type.value, ...(id ? { genre: String(id) } : {}) } })
</script>

<template>
  <div class="container">
    <div class="tabs" role="tablist">
      <RouterLink
        v-for="t in TYPES"
        :key="t.value"
        role="tab"
        :aria-selected="type === t.value"
        :class="['tab', { active: type === t.value }]"
        :to="{ path: '/search', query: { ...(query ? { q: query } : {}), type: t.value } }"
      >{{ t.label }}</RouterLink>
    </div>

    <nav v-if="!query && genres.length" ref="chipsNav" class="chips" aria-label="Genres">
      <RouterLink :to="chipLink('')" :class="['chip', { active: !genre }]">All</RouterLink>
      <RouterLink
        v-for="g in genres"
        :key="g.id"
        :to="chipLink(g.id)"
        :class="['chip', { active: genre === String(g.id) }]"
      >{{ g.name }}</RouterLink>
    </nav>

    <h1 class="heading">{{ heading }}</h1>

    <SetupNotice v-if="needsToken" />
    <div v-else-if="error" class="state error">{{ error }}</div>
    <div v-else-if="!loading && !cards.length" class="state">No results. Try a different title.</div>
    <template v-else>
      <MediaGrid :cards="cards" :loading="loading" />
      <div v-if="!loading && (hasMore || moreError)" class="more">
        <p v-if="moreError" class="state error">{{ moreError }}</p>
        <button type="button" class="btn" :disabled="loadingMore" @click="loadMore">
          {{ loadingMore ? 'Loading…' : moreError ? 'Try again' : 'Load more' }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.tabs { display: flex; gap: 8px; margin-top: 24px; flex-wrap: wrap; }
.tab {
  padding: 8px 16px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--muted);
  font-weight: 600;
}
.tab.active { background: var(--accent); border-color: var(--accent); color: #fff; }
.chips {
  position: relative;
  display: flex;
  gap: 8px;
  margin-top: 16px;
  overflow-x: auto;
  padding-bottom: 6px;
  scrollbar-width: thin;
}
.chip {
  flex-shrink: 0;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  color: var(--muted);
  font-size: 0.88rem;
  white-space: nowrap;
}
.chip:hover { color: var(--text); border-color: var(--muted); }
.chip.active { color: var(--text); border-color: var(--accent); background: rgba(139, 92, 246, 0.18); }
.heading { font-size: 1.4rem; margin: 20px 0 16px; }
.more { display: grid; justify-items: center; gap: 12px; margin-top: 28px; }
.more .btn { min-width: 160px; justify-content: center; }
.more .btn:disabled { opacity: 0.6; cursor: wait; }
</style>
