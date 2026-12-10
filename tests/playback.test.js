import { describe, it, expect } from 'vitest'
import { createPositionTracker } from '../src/lib/playback.js'

describe('createPositionTracker', () => {
  it('remembers the last timed position and duration', () => {
    const t = createPositionTracker()
    t.observe({ event: 'timeupdate', currentTime: 50, duration: 100 })
    t.observe({ event: 'seeked', currentTime: 70, duration: 100 })
    expect(t.position).toBe(70)
    expect(t.duration).toBe(100)
  })

  it('keeps the duration when an event has none (VidRift pause)', () => {
    const t = createPositionTracker()
    t.observe({ event: 'timeupdate', currentTime: 50, duration: 100 })
    t.observe({ event: 'pause', currentTime: 60, duration: 0 })
    expect(t.position).toBe(60)
    expect(t.duration).toBe(100)
  })

  it('ignores the time on play events', () => {
    const t = createPositionTracker()
    t.observe({ event: 'timeupdate', currentTime: 50, duration: 100 })
    t.observe({ event: 'play', currentTime: 0, duration: 0 })
    expect(t.position).toBe(50)
  })

  it('starts over when the episode changes', () => {
    const t = createPositionTracker()
    t.observe({ event: 'timeupdate', currentTime: 500, duration: 1400 })
    t.observe({ event: 'episode', currentTime: 0, duration: 0 }, true)
    expect(t.position).toBe(0)
    expect(t.duration).toBe(0)
    t.observe({ event: 'timeupdate', currentTime: 8, duration: 1300 }, true)
    expect(t.position).toBe(8)
    expect(t.duration).toBe(1300)
  })

  it('starts over after the video ends', () => {
    const t = createPositionTracker()
    t.observe({ event: 'timeupdate', currentTime: 1390, duration: 1400 })
    t.observe({ event: 'ended', currentTime: 1400, duration: 1400 })
    expect(t.position).toBe(0)
  })

  it('resumes from the live position, else the saved one for this episode', () => {
    const t = createPositionTracker()
    const saved = { season: 1, episode: 2, currentTime: 300 }
    expect(t.resumeAt(saved, { season: 1, episode: 2 })).toBe(300)
    expect(t.resumeAt(saved, { season: 1, episode: 3 })).toBe(0)
    t.observe({ event: 'timeupdate', currentTime: 9, duration: 100 })
    expect(t.resumeAt(saved, { season: 1, episode: 2 })).toBe(300)
    t.observe({ event: 'timeupdate', currentTime: 420, duration: 1400 })
    expect(t.resumeAt(saved, { season: 1, episode: 2 })).toBe(420)
  })

  it('starts at the resume time', () => {
    const t = createPositionTracker(552)
    expect(t.position).toBe(552)
    expect(t.resumeAt(null, {})).toBe(552)
  })

  it('skips a timeupdate that jumps back to the start (a player reloading its stream)', () => {
    const t = createPositionTracker(552)
    expect(t.observe({ event: 'timeupdate', currentTime: 0, duration: 0 })).toBe(false)
    expect(t.observe({ event: 'timeupdate', currentTime: 1.2, duration: 6121 })).toBe(false)
    expect(t.position).toBe(552)
    expect(t.observe({ event: 'timeupdate', currentTime: 553, duration: 6121 })).toBe(true)
    expect(t.position).toBe(553)
  })

  it('still follows the viewer back to the start by seeking', () => {
    const t = createPositionTracker(552)
    expect(t.observe({ event: 'seeked', currentTime: 0, duration: 6121 })).toBe(true)
    expect(t.observe({ event: 'timeupdate', currentTime: 2, duration: 6121 })).toBe(true)
    expect(t.position).toBe(2)
  })

  it('acts on every other event', () => {
    const t = createPositionTracker(552)
    expect(t.observe({ event: 'play', currentTime: 0, duration: 0 })).toBe(true)
    expect(t.observe({ event: 'ended', currentTime: 0, duration: 0 })).toBe(true)
    expect(t.observe({ event: 'timeupdate', currentTime: 3, duration: 1400 }, true)).toBe(true)
  })
})
