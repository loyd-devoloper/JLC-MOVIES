import { ACCENT } from './vidy.js'

export const CINELITE_ORIGIN = 'https://embed.cinelite.xyz'

/**
 * CineLite embed URL: movies and TV by TMDB id, anime by AniList id. `t` is the start time.
 * It runs a Cloudflare "not a robot" check and click ads (pop-ups) of its own.
 */
export function buildCineLiteUrl({ type, id, season, episode, startAt = 0 }) {
  let path
  if (type === 'movie') path = `/movie/${id}`
  else if (type === 'tv') path = `/tv/${id}/${season || 1}/${episode || 1}`
  else if (type === 'anime') path = `/anime/${id}/${episode || 1}`
  else throw new Error(`Unknown media type: ${type}`)

  const params = new URLSearchParams({ color: ACCENT })
  if (Number(startAt) > 0) params.set('t', String(Math.floor(startAt)))
  return `${CINELITE_ORIGIN}${path}?${params}`
}

const num = (v) => (v != null && Number.isFinite(Number(v)) ? Number(v) : undefined)

/**
 * CineLite `CINELITE_PLAYBACK_PROGRESS` → normalized player event, or null.
 * Its `completed` turns true at 95% and stays on every later message, so those stay timeupdates
 * (the library finishes a title there); only a completed message at time 0 (its own "done") is
 * `ended`. Anime always says season 1: only the episode is kept.
 */
export function parseCineLiteMessage(message) {
  if (!message || typeof message !== 'object' || message.type !== 'CINELITE_PLAYBACK_PROGRESS') return null
  const p = message.payload
  if (!p || typeof p !== 'object') return null
  const time = num(p.currentTime)
  if (time === undefined) return null

  const event = p.completed && !(time > 0) ? 'ended' : 'timeupdate'
  const result = { event, currentTime: time, duration: num(p.duration) ?? 0 }
  if (!p.isAnime && num(p.season) !== undefined) result.season = num(p.season)
  if (num(p.episode) !== undefined) result.episode = num(p.episode)
  return result
}
