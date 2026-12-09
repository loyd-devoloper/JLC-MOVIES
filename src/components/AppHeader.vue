<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const query = ref('')

watch(
  () => route.query.q,
  (q) => { query.value = typeof q === 'string' ? q : '' },
  { immediate: true },
)

function submit() {
  const q = query.value.trim()
  const type = route.name === 'search' && route.query.type ? route.query.type : 'movie'
  router.push({ path: '/search', query: { ...(q ? { q } : {}), type } })
}

const links = [
  { label: 'Movies', type: 'movie' },
  { label: 'TV', type: 'tv' },
  { label: 'Anime', type: 'anime' },
]
const isActive = (type) => route.name === 'search' && (route.query.type || 'movie') === type
</script>

<template>
  <header class="header">
    <RouterLink to="/" class="logo">Sinehan</RouterLink>
    <nav class="nav">
      <RouterLink to="/" :class="{ active: route.name === 'home' }">Home</RouterLink>
      <RouterLink
        v-for="link in links"
        :key="link.type"
        :to="{ path: '/search', query: { ...(route.query.q ? { q: route.query.q } : {}), type: link.type } }"
        :class="{ active: isActive(link.type) }"
      >{{ link.label }}</RouterLink>
    </nav>
    <form class="search" role="search" @submit.prevent="submit">
      <input v-model="query" type="search" placeholder="Search titles…" aria-label="Search titles" />
    </form>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 12px var(--pad);
  background: rgba(11, 11, 16, 0.85);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
}
.logo {
  font-weight: 800;
  font-size: 1.3rem;
  letter-spacing: -0.02em;
  color: var(--accent);
}
.nav { display: flex; gap: 18px; }
.nav a { color: var(--muted); font-weight: 500; }
.nav a:hover, .nav a.active { color: var(--text); }
.search { margin-left: auto; flex: 0 1 280px; }
.search input {
  width: 100%;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.search input:focus { border-color: var(--accent); outline: none; }

@media (max-width: 700px) {
  .header { flex-wrap: wrap; gap: 10px 18px; }
  .search { order: 3; flex: 1 1 100%; margin-left: 0; }
  .nav { gap: 14px; font-size: 0.95rem; }
}
</style>
