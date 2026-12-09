<script setup>
import { computed, reactive } from 'vue'
import MediaRow from '../components/MediaRow.vue'
import MediaCard from '../components/MediaCard.vue'
import SetupNotice from '../components/SetupNotice.vue'
import { library } from '../stores/library.js'
import { hasTmdbToken, getTrending } from '../api/tmdb.js'
import { getTrendingAnime } from '../api/anilist.js'
import { watchPath, episodeLabel } from '../lib/links.js'

const hasToken = hasTmdbToken()

function load(fn) {
  const row = reactive({ cards: [], loading: true, error: '' })
  fn()
    .then((cards) => { row.cards = cards })
    .catch((err) => { row.error = err.message || 'Could not load this row.' })
    .finally(() => { row.loading = false })
  return row
}

const rows = [
  ...(hasToken
    ? [
        { title: 'Trending Movies', to: '/search?type=movie', row: load(() => getTrending('movie')) },
        { title: 'Trending TV Shows', to: '/search?type=tv', row: load(() => getTrending('tv')) },
      ]
    : []),
  { title: 'Trending Anime', to: '/search?type=anime', row: load(getTrendingAnime) },
]

const continueWatching = computed(() => library.state.progress)

function subtitle(entry) {
  const parts = [episodeLabel(entry)]
  if (entry.duration > 0) parts.push(`${Math.round((entry.currentTime / entry.duration) * 100)}%`)
  return parts.filter(Boolean).join(' · ') || 'Resume'
}
</script>

<template>
  <div class="container">
    <MediaRow v-if="continueWatching.length" title="Continue Watching">
      <MediaCard
        v-for="entry in continueWatching"
        :key="entry.key"
        :card="entry"
        :to="watchPath(entry)"
        :subtitle="subtitle(entry)"
        :progress="entry.duration > 0 ? entry.currentTime / entry.duration : 0"
      />
    </MediaRow>

    <MediaRow v-if="library.state.list.length" title="My List" :cards="library.state.list" />

    <section v-if="!hasToken">
      <h2 class="section-title">Movies &amp; TV</h2>
      <SetupNotice />
    </section>

    <MediaRow
      v-for="item in rows"
      :key="item.title"
      :title="item.title"
      :to="item.to"
      :cards="item.row.cards"
      :loading="item.row.loading"
      :error="item.row.error"
    />
  </div>
</template>
