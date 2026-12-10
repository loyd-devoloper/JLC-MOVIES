import { ACCENT } from './vidy.js'

export const BINGE_ORIGIN = 'https://bingeapi.st'

const MIN_RESUME_SECONDS = 10

/**
 * BingeAPI embed URL, movies and TV by TMDB id (no anime). `resume=0`: the app picks the start
 * time and seeks by message. For TV, `episodes=0&next=0`: its events don't say which episode is
 * playing, so moving to another one inside the player would save progress to the wrong episode.
 * It still plays the next episode by itself after `ended`, and the app follows that.
 */
export function buildBingeUrl({ type, id, season, episode }) {
  let path
  if (type === 'movie') path = `/embed/movie/${id}`
  else if (type === 'tv') path = `/embed/tv/${id}/${season || 1}/${episode || 1}`
  else throw new Error(`BingeAPI can't play ${type}`)

  const params = new URLSearchParams({ color: ACCENT, resume: '0' })
  if (type === 'tv') {
    params.set('episodes', '0')
    params.set('next', '0')
  }
  return `${BINGE_ORIGIN}${path}?${params}`
}

const num = (v) => (v != null && Number.isFinite(Number(v)) ? Number(v) : undefined)

/**
 * BingeAPI event `{ source: 'bingeapi_player', event, info }` → normalized player event, or null.
 * `time` and `seek` carry the position, `duration` the length; `pause` has no time, so it is
 * dropped (saving it would write 0).
 */
export function parseBingeMessage(payload) {
  if (!payload || typeof payload !== 'object' || payload.source !== 'bingeapi_player') return null
  const info = num(payload.info)
  switch (payload.event) {
    case 'time':
      return info === undefined ? null : { event: 'timeupdate', currentTime: info, duration: 0 }
    case 'seek':
      return info === undefined ? null : { event: 'seeked', currentTime: info, duration: 0 }
    case 'duration':
      return info > 0 ? { event: 'duration', currentTime: 0, duration: info } : null
    case 'play':
    case 'ended':
      return { event: payload.event, currentTime: 0, duration: 0 }
    default:
      return null
  }
}

/**
 * Keeps BingeAPI at the viewer's place. It drops commands until the video has loaded, so the seek to
 * `resumeAt` waits for its first duration (> 0) or time event. When one of its servers fails it moves on
 * to the next (`serverchange`), which starts over at 0: then it seeks back to the last time seen, the same way.
 */
export function createBingeResume(resumeAt, send) {
  let last = Number(resumeAt) || 0
  let pending = last > MIN_RESUME_SECONDS
  return {
    onMessage(data) {
      if (data?.source !== 'bingeapi_player') return
      if (data.event === 'serverchange') {
        pending = last > MIN_RESUME_SECONDS
        return
      }
      if (!pending) {
        if (data.event === 'time' && Number(data.info) > 0) last = Number(data.info)
        return
      }
      const loaded = (data.event === 'duration' && Number(data.info) > 0) || data.event === 'time'
      if (!loaded) return
      pending = false
      send({ source: 'bingeapi_player_command', command: 'seek', value: Math.floor(last) })
    },
  }
}
