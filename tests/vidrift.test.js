import { describe, it, expect } from 'vitest'
import { buildVidRiftUrl, parseVidRiftMessage, createVidRiftResume, VIDRIFT_ORIGIN } from '../src/lib/vidrift.js'

describe('buildVidRiftUrl', () => {
  it('builds movie, tv and anime urls with brand color and no lock', () => {
    expect(buildVidRiftUrl({ type: 'movie', id: 550 }))
      .toBe('https://embed.vidrift.net/embed/movie/550?brandColor=8B5CF6&hide=lock')
    expect(buildVidRiftUrl({ type: 'tv', id: 1396, season: 2, episode: 3 }))
      .toBe('https://embed.vidrift.net/embed/tv/1396/2/3?brandColor=8B5CF6&hide=lock')
    expect(buildVidRiftUrl({ type: 'anime', id: 21, episode: 5 }))
      .toBe('https://embed.vidrift.net/embed/anilist/21/5?brandColor=8B5CF6&hide=lock')
  })

  it('defaults tv to S1 E1 and never asks for downloads', () => {
    const url = buildVidRiftUrl({ type: 'tv', id: 1396 })
    expect(new URL(url).pathname).toBe('/embed/tv/1396/1/1')
    expect(url).not.toContain('download')
    expect(VIDRIFT_ORIGIN).toBe('https://embed.vidrift.net')
  })
})

describe('parseVidRiftMessage', () => {
  it('maps a real progress message to timeupdate', () => {
    const msg = { type: 'vidrift:progress', tmdbId: '294607', mediaType: 'tv', season: 1, episode: 1, anilist: null, currentTime: 120.08, duration: 2096.34 }
    expect(parseVidRiftMessage(msg)).toEqual({ event: 'timeupdate', currentTime: 120.08, duration: 2096.34, season: 1, episode: 1 })
  })

  it('maps paused, unpaused, ended and episode', () => {
    expect(parseVidRiftMessage({ type: 'vidrift:paused', currentTime: 50 })).toEqual({ event: 'pause', currentTime: 50, duration: 0 })
    expect(parseVidRiftMessage({ type: 'vidrift:unpaused' })?.event).toBe('play')
    expect(parseVidRiftMessage({ type: 'vidrift:ended', currentTime: 2000, duration: 2000 })?.event).toBe('ended')
    expect(parseVidRiftMessage({ type: 'vidrift:episode', season: 1, episode: 4 })).toEqual({ event: 'episode', currentTime: 0, duration: 0, season: 1, episode: 4 })
  })

  it('drops timed events without a time and unknown types', () => {
    expect(parseVidRiftMessage({ type: 'vidrift:progress', duration: 100 })).toBeNull()
    expect(parseVidRiftMessage({ type: 'vidrift:paused' })).toBeNull()
    expect(parseVidRiftMessage({ type: 'vidrift:ui-visible' })).toBeNull()
    expect(parseVidRiftMessage(null)).toBeNull()
  })

  it('uses the AniList episode for anime and drops the TMDB season', () => {
    const msg = { type: 'vidrift:progress', season: 2, episode: 7, anilist: { id: 21, mal: 21, episode: 31 }, currentTime: 60, duration: 1400 }
    expect(parseVidRiftMessage(msg)).toEqual({ event: 'timeupdate', currentTime: 60, duration: 1400, episode: 31 })
  })
})

describe('createVidRiftResume', () => {
  const setup = (at) => {
    const sent = []
    return { sent, resume: createVidRiftResume(at, (m) => sent.push(m)) }
  }

  it('asks for state until the video has a duration, then resumes once', () => {
    const { sent, resume } = setup(174.6)
    expect(resume.active).toBe(true)
    expect(resume.tick()).toBe(true)
    resume.onMessage({ type: 'vidrift:state', duration: 0 })
    resume.onMessage({ type: 'vidrift:state', duration: 2000 })
    resume.onMessage({ type: 'vidrift:state', duration: 2000 })
    expect(sent).toEqual([{ type: 'vidrift:get-state' }, { type: 'vidrift:resume', currentTime: 174 }])
    expect(resume.tick()).toBe(false)
  })

  it('gives up after 30 tries', () => {
    const { sent, resume } = setup(100)
    for (let i = 0; i < 30; i++) expect(resume.tick()).toBe(true)
    expect(resume.tick()).toBe(false)
    expect(sent).toHaveLength(30)
  })

  it('does nothing at or below 10 seconds', () => {
    const { sent, resume } = setup(10)
    expect(resume.active).toBe(false)
    expect(resume.tick()).toBe(false)
    resume.onMessage({ type: 'vidrift:state', duration: 2000 })
    expect(sent).toEqual([])
  })
})
