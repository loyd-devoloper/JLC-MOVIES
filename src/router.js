import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'

const DetailsView = () => import('./views/DetailsView.vue')
const WatchView = () => import('./views/WatchView.vue')
const SearchView = () => import('./views/SearchView.vue')

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/search', name: 'search', component: SearchView },
    { path: '/movie/:id', name: 'movie', component: DetailsView, meta: { type: 'movie' } },
    { path: '/tv/:id', name: 'tv', component: DetailsView, meta: { type: 'tv' } },
    { path: '/anime/:id', name: 'anime', component: DetailsView, meta: { type: 'anime' } },
    { path: '/watch/movie/:id', name: 'watch-movie', component: WatchView, meta: { type: 'movie' } },
    { path: '/watch/tv/:id/:season/:episode', name: 'watch-tv', component: WatchView, meta: { type: 'tv' } },
    { path: '/watch/anime/:id/:episode', name: 'watch-anime', component: WatchView, meta: { type: 'anime' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
