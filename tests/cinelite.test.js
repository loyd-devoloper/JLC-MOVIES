import { describe, it, expect } from 'vitest'
import { buildCineLiteUrl, parseCineLiteMessage, CINELITE_ORIGIN } from '../src/lib/cinelite.js'

describe('buildCineLiteUrl', () => {
  it('builds movie, tv and anime (AniList id) urls with color', () => {
    expect(buildCineLiteUrl({ type: 'movie', id: 550 })).toBe('https://embed.cinelite.xyz/movie/550?color=8B5CF6')
    expect(buildCineLiteUrl({ type: 'tv', id: 1396, season: 2, episode: 3 })).toBe('https://embed.cinelite.xyz/tv/1396/2/3?color=8B5CF6')
    expect(buildCineLiteUrl({ type: 'anime', id: 21, episode: 5 })).toBe('https://embed.cinelite.xyz/anime/21/5?color=8B5CF6')
    expect(CINELITE_ORIGIN).toBe('https://embed.cinelite.xyz')
  })

  it('defaults to the first episode and adds a floored start time', () => {
    expect(new URL(buildCineLiteUrl({ type: 'tv', id: 1396 })).pathname).toBe('/tv/1396/1/1')
    expect(new URL(buildCineLiteUrl({ type: 'anime', id: 21 })).pathname).toBe('/anime/21/1')
    expect(buildCineLiteUrl({ type: 'movie', id: 550, startAt: 95.9 })).toBe('https://embed.cinelite.xyz/movie/550?color=8B5CF6&t=95')
  })

  it('refuses unknown types', () => {
    expect(() => buildCineLiteUrl({ type: 'music', id: 1 })).toThrow()
  })
})

const progress = (payload) => ({ type: 'CINELITE_PLAYBACK_PROGRESS', payload })

describe('parseCineLiteMessage', () => {
  it('reads a tv progress message', () => {
    const p = { mediaId: 1396, isTv: true, isAnime: false, season: 1, episode: 4, currentTime: 120.5, duration: 2900, progress: 4.1, completed: false }
    expect(parseCineLiteMessage(progress(p))).toEqual({ event: 'timeupdate', currentTime: 120.5, duration: 2900, season: 1, episode: 4 })
  })

  it('reads a movie without season or episode', () => {
    const p = { isTv: false, isAnime: false, season: null, episode: null, currentTime: 60, duration: 8000, completed: false }
    expect(parseCineLiteMessage(progress(p))).toEqual({ event: 'timeupdate', currentTime: 60, duration: 8000 })
  })

  it('keeps only the episode for anime (its season is always 1)', () => {
    const p = { isTv: true, isAnime: true, season: 1, episode: 31, currentTime: 60, duration: 1400, completed: false }
    expect(parseCineLiteMessage(progress(p))).toEqual({ event: 'timeupdate', currentTime: 60, duration: 1400, episode: 31 })
  })

  it('keeps reporting time past 95% (the library finishes it there)', () => {
    const p = { isTv: false, isAnime: false, currentTime: 7700, duration: 8000, completed: true }
    expect(parseCineLiteMessage(progress(p))?.event).toBe('timeupdate')
  })

  it('treats a completed message at time 0 as ended', () => {
    const p = { isTv: true, isAnime: false, season: 1, episode: 4, currentTime: 0, duration: 2900, progress: 0, completed: true }
    expect(parseCineLiteMessage(progress(p))).toEqual({ event: 'ended', currentTime: 0, duration: 2900, season: 1, episode: 4 })
  })

  it('ignores other messages and progress without a time', () => {
    expect(parseCineLiteMessage({ type: 'CINELITE_REQUEST_ADDONS' })).toBeNull()
    expect(parseCineLiteMessage({ type: 'CINELITE_EXIT_PLAYER' })).toBeNull()
    expect(parseCineLiteMessage(progress({ duration: 100 }))).toBeNull()
    expect(parseCineLiteMessage(progress(null))).toBeNull()
    expect(parseCineLiteMessage(null)).toBeNull()
  })
})
