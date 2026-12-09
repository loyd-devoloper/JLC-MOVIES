import { ACCENT } from './vidy.js'

export const VIDRIFT_ORIGIN = 'https://embed.vidrift.net'

const MIN_RESUME_SECONDS = 10
const MAX_STATE_TRIES = 30

/**
 * VidRift embed URL. `hide=lock`: the APK has its own lock. Never `download=1`.
 */
export function buildVidRiftUrl({ type, id, season, episode }) {
  let path
  if (type === 'movie') path = `/embed/movie/${id}`
  else if (type === 'tv') path = `/embed/tv/${id}/${season || 1}/${episode || 1}`
  else if (type === 'anime') path = `/embed/anilist/${id}/${episode || 1}`
  else throw new Error(`Unknown media type: ${type}`)
  return `${VIDRIFT_ORIGIN}${path}?brandColor=${ACCENT}&hide=lock`
}

const EVENTS = {
  'vidrift:progress': 'timeupdate',
  'vidrift:paused': 'pause',
  'vidrift:unpaused': 'play',
  'vidrift:ended': 'ended',
  'vidrift:episode': 'episode',
}
// Events whose position matters; without a time they would save 0.
const TIMED = new Set(['timeupdate', 'pause'])

const num = (v) => (v != null && Number.isFinite(Number(v)) ? Number(v) : undefined)

/**
 * VidRift message object → normalized player event, or null.
 * Anime plays through a TMDB mapping, so its season/episode are TMDB's;
 * the AniList episode in `anilist.episode` is the one the app tracks.
 */
export function parseVidRiftMessage(payload) {
  if (!payload || typeof payload !== 'object') return null
  const event = EVENTS[payload.type]
  if (!event) return null
  const time = num(payload.currentTime)
  if (time === undefined && TIMED.has(event)) return null

  const result = { event, currentTime: time ?? 0, duration: num(payload.duration) ?? 0 }
  const animeEpisode = num(payload.anilist?.episode)
  if (animeEpisode !== undefined) {
    result.episode = animeEpisode
  } else {
    if (num(payload.season) !== undefined) result.season = num(payload.season)
    if (num(payload.episode) !== undefined) result.episode = num(payload.episode)
  }
  return result
}

/**
 * VidRift has no start-time parameter: once loaded, ask for its state (call `tick` every second)
 * until the video has a duration, then send one resume.
 */
export function createVidRiftResume(resumeAt, send) {
  const active = Number(resumeAt) > MIN_RESUME_SECONDS
  let tries = 0
  let resumed = false
  return {
    active,
    tick() {
      if (!active || resumed || tries >= MAX_STATE_TRIES) return false
      tries++
      send({ type: 'vidrift:get-state' })
      return true
    },
    onMessage(data) {
      if (!active || resumed || data?.type !== 'vidrift:state' || !(Number(data.duration) > 0)) return
      resumed = true
      send({ type: 'vidrift:resume', currentTime: Math.floor(resumeAt) })
    },
  }
}
