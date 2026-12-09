export const VIDY_BASE = 'https://vidy.st'
export const ACCENT = '8B5CF6'

const EVENTS = new Set(['timeupdate', 'play', 'pause', 'ended', 'seeked'])
// Events whose position matters; without a time they would save 0.
const TIMED = new Set(['timeupdate', 'pause', 'seeked'])

/**
 * Build the vidy.st iframe URL for a movie, TV episode or anime episode.
 */
export function buildEmbedUrl({ type, id, season, episode, progress, color = ACCENT, autoplay = false }) {
  let path
  if (type === 'movie') path = `/movie/${id}`
  else if (type === 'tv') path = `/tv/${id}/${season || 1}/${episode || 1}`
  else if (type === 'anime') path = `/anime/${id}/${episode || 1}`
  else throw new Error(`Unknown media type: ${type}`)

  const params = new URLSearchParams()
  params.set('color', String(color).replace('#', '').toUpperCase())
  if (Number(progress) > 0) params.set('progress', String(Math.floor(progress)))
  if (autoplay) params.set('autoplay', 'true')
  if (type !== 'movie') {
    params.set('nextEpisode', 'true')
    params.set('episodeSelector', 'true')
    params.set('autoplayNextEpisode', 'true')
  }
  return `${VIDY_BASE}${path}?${params}`
}

/**
 * Turn a postMessage payload from the player into a normalized event,
 * or null when it is not a playback event we understand.
 */
export function parsePlayerMessage(raw) {
  let payload = raw
  if (typeof raw === 'string') {
    try {
      payload = JSON.parse(raw)
    } catch {
      return null
    }
  }
  if (!payload || typeof payload !== 'object') return null

  const data =
    payload.type === 'PLAYER_EVENT' && payload.data && typeof payload.data === 'object'
      ? payload.data
      : payload
  if (!EVENTS.has(data.event)) return null

  // vidy.st sends two shapes: { currentTime, duration } and { timestamp, duration, progress(%) }.
  const time = data.currentTime ?? data.timestamp
  if (TIMED.has(data.event) && !Number.isFinite(Number(time ?? NaN))) return null

  const result = {
    event: data.event,
    currentTime: Number(time) || 0,
    duration: Number(data.duration) || 0,
  }
  for (const key of ['season', 'episode']) {
    if (data[key] != null && Number.isFinite(Number(data[key]))) result[key] = Number(data[key])
  }
  return result
}
