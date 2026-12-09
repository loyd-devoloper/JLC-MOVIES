import { MIN_RESUME_SECONDS, resumePosition } from './servers.js'

// Events whose currentTime is the viewer's place in the video.
const TIMED = new Set(['timeupdate', 'pause', 'seeked'])

/**
 * The last place seen in the player, so a server switch can start the new one there.
 * Pass `episodeChanged` when the event moved to another episode.
 */
export function createPositionTracker() {
  let position = 0
  let duration = 0
  return {
    get position() { return position },
    get duration() { return duration },
    observe(e, episodeChanged = false) {
      if (episodeChanged || e.event === 'ended') {
        position = 0
        duration = 0
        if (e.event === 'ended') return
      }
      if (TIMED.has(e.event)) position = e.currentTime
      if (e.duration > 0) duration = e.duration
    },
    resumeAt(saved, current) {
      return position > MIN_RESUME_SECONDS ? position : resumePosition(saved, current)
    },
  }
}
