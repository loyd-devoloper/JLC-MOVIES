import { MIN_RESUME_SECONDS, resumePosition } from './servers.js'

// Events whose currentTime is the viewer's place in the video.
const TIMED = new Set(['timeupdate', 'pause', 'seeked'])

/**
 * The last place seen in the player, so a server switch can start the new one there.
 * Starts at `startAt` (the resume time). Pass `episodeChanged` when the event moved to another episode.
 * `observe` returns false for an event to skip: a timeupdate back under 10 s while the viewer is past that
 * (a player reloading its stream, like BingeAPI falling back to another server, reports 0 for a moment).
 */
export function createPositionTracker(startAt = 0) {
  let position = Number(startAt) || 0
  let duration = 0
  return {
    get position() { return position },
    get duration() { return duration },
    observe(e, episodeChanged = false) {
      if (episodeChanged || e.event === 'ended') {
        position = 0
        duration = 0
        if (e.event === 'ended') return true
      }
      if (e.event === 'timeupdate' && e.currentTime < MIN_RESUME_SECONDS && position > MIN_RESUME_SECONDS) return false
      if (TIMED.has(e.event)) position = e.currentTime
      if (e.duration > 0) duration = e.duration
      return true
    },
    resumeAt(saved, current) {
      return position > MIN_RESUME_SECONDS ? position : resumePosition(saved, current)
    },
  }
}
