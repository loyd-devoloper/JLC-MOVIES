import { ACCENT } from './vidy.js'

export const VIDORA_BASE = 'https://vidora.ac'

/**
 * Vidora embed URL for movies and TV (TMDB ids). Its anime route takes MyAnimeList ids,
 * which the app doesn't have, so anime is refused.
 */
export function buildVidoraUrl({ type, id, season, episode, startAt = 0 }) {
  let path
  if (type === 'movie') path = `/movie/${id}`
  else if (type === 'tv') path = `/tv/${id}/${season || 1}/${episode || 1}`
  else throw new Error(`Vidora can't play ${type} here`)

  const params = new URLSearchParams({ primaryColor: ACCENT, autoplay: 'true' })
  if (type === 'tv') params.set('nextbutton', 'true')
  if (Number(startAt) > 0) params.set('startAt', String(Math.floor(startAt)))
  return `${VIDORA_BASE}${path}?${params}`
}
