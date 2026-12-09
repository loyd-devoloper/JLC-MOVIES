<script setup>
import AppHeader from './components/AppHeader.vue'
</script>

<template>
  <AppHeader />
  <main>
    <RouterView :key="$route.fullPath" />
  </main>
  <footer class="footer container">
    Movie and TV data from <a href="https://www.themoviedb.org/" target="_blank" rel="noopener">TMDB</a>.
    This product uses the TMDB API but is not endorsed or certified by TMDB.
    Anime data from <a href="https://anilist.co/" target="_blank" rel="noopener">AniList</a>.
  </footer>
</template>

<style scoped>
.footer {
  padding-top: 24px;
  padding-bottom: 32px;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 0.8rem;
}
.footer a { color: var(--text); text-decoration: underline; }
</style>
