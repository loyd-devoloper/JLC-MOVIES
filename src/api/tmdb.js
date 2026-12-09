import { fromTmdb, tmdbImage } from './normalize.js'

const API_BASE = 'https://api.themoviedb.org/3'
const TOKEN = (import.meta.env.VITE_TMDB_TOKEN || '').trim()

export const hasTmdbToken = () => TOKEN.length > 0

/**
 * Build the URL and headers for a TMDB request. Accepts either the
 * "API Read Access Token" (Bearer) or the 32-character v3 API key.
 */
export function tmdbRequest(path, params, token) {
  const credential = (token || '').trim()
  const search = new URLSearchParams(params)
  const headers = { Accept: 'application/json' }
  if (/^[0-9a-f]{32}$/i.test(credential)) search.set('api_key', credential)
  else headers.Authorization = `Bearer ${credential}`
  const query = search.toString()
  return { url: `${API_BASE}${path}${query ? `?${query}` : ''}`, headers }
}

async function tmdbFetch(path, params = {}) {
  const { url, headers } = tmdbRequest(path, params, TOKEN)
  const res = await fetch(url, { headers })
  if (res.status === 401) throw new Error('TMDB token is invalid — check VITE_TMDB_TOKEN in .env')
  if (!res.ok) throw new Error(`TMDB request failed (${res.status})`)
  return res.json()
}

const MAX_PAGE = 500 // TMDB refuses pages above 500

export function browseRequest(type, genre, page) {
  if (genre) {
    return {
      path: `/discover/${type}`,
      params: { with_genres: String(genre), sort_by: 'popularity.desc', include_adult: 'false', page: String(page) },
    }
  }
  return { path: `/trending/${type}/week`, params: { page: String(page) } }
}

export function toPage(data, type) {
  return {
    cards: (data.results || []).map((item) => fromTmdb(item, type)),
    page: data.page,
    hasMore: data.page < Math.min(data.total_pages || 0, MAX_PAGE),
  }
}

export async function browseTmdb(type, { genre, page = 1 } = {}) {
  const { path, params } = browseRequest(type, genre, page)
  return toPage(await tmdbFetch(path, params), type)
}

export async function getTrending(type) {
  return (await browseTmdb(type)).cards
}

export async function searchTmdb(type, query, page = 1) {
  if (!query || !query.trim()) return { cards: [], page: 1, hasMore: false }
  const data = await tmdbFetch(`/search/${type}`, { query: query.trim(), include_adult: 'false', page: String(page) })
  return toPage(data, type)
}

const genreCache = {}
export function getGenres(type) {
  genreCache[type] ??= tmdbFetch(`/genre/${type}/list`)
    .then((data) => data.genres || [])
    .catch((err) => {
      delete genreCache[type]
      throw err
    })
  return genreCache[type]
}

export async function getMovie(id) {
  const data = await tmdbFetch(`/movie/${id}`)
  return {
    ...fromTmdb(data, 'movie'),
    genres: (data.genres || []).map((g) => g.name),
    runtime: data.runtime || null,
  }
}

export async function getTv(id) {
  const data = await tmdbFetch(`/tv/${id}`)
  const last = data.last_episode_to_air
  return {
    ...fromTmdb(data, 'tv'),
    genres: (data.genres || []).map((g) => g.name),
    seasons: (data.seasons || []).map((s) => ({
      season_number: s.season_number,
      name: s.name,
      episode_count: s.episode_count,
    })),
    lastAired: last ? { season: last.season_number, episode: last.episode_number } : null,
  }
}

export async function getSeason(id, season) {
  const data = await tmdbFetch(`/tv/${id}/season/${season}`)
  const today = new Date().toISOString().slice(0, 10)
  return (data.episodes || []).map((ep) => ({
    episode: ep.episode_number,
    name: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview || '',
    still: tmdbImage(ep.still_path, 'w300'),
    airDate: ep.air_date || '',
    aired: !!ep.air_date && ep.air_date <= today,
  }))
}
