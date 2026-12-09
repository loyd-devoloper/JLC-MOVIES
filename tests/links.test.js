import { describe, it, expect } from 'vitest'
import { watchPath, episodeLabel } from '../src/lib/links.js'

describe('watchPath', () => {
  it('builds player routes per type', () => {
    expect(watchPath({ type: 'movie', id: 5 })).toBe('/watch/movie/5')
    expect(watchPath({ type: 'tv', id: 7, season: 2, episode: 3 })).toBe('/watch/tv/7/2/3')
    expect(watchPath({ type: 'anime', id: 21, episode: 9 })).toBe('/watch/anime/21/9')
  })

  it('defaults missing season and episode to 1', () => {
    expect(watchPath({ type: 'tv', id: 7 })).toBe('/watch/tv/7/1/1')
    expect(watchPath({ type: 'anime', id: 21 })).toBe('/watch/anime/21/1')
  })
})

describe('episodeLabel', () => {
  it('labels episodes per type', () => {
    expect(episodeLabel({ type: 'tv', season: 1, episode: 3 })).toBe('S1·E3')
    expect(episodeLabel({ type: 'anime', episode: 4 })).toBe('Ep 4')
    expect(episodeLabel({ type: 'movie' })).toBe('')
  })
})
