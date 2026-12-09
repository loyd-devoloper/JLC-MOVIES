import { describe, it, expect } from 'vitest'
import { buildVidoraUrl } from '../src/lib/vidora.js'
import { parsePlayerMessage } from '../src/lib/vidy.js'

describe('buildVidoraUrl', () => {
  it('builds a movie url with color and autoplay', () => {
    expect(buildVidoraUrl({ type: 'movie', id: 550 })).toBe('https://vidora.ac/movie/550?primaryColor=8B5CF6&autoplay=true')
  })

  it('adds the next button for tv and a floored start time', () => {
    expect(buildVidoraUrl({ type: 'tv', id: 1396, season: 2, episode: 3, startAt: 95.9 }))
      .toBe('https://vidora.ac/tv/1396/2/3?primaryColor=8B5CF6&autoplay=true&nextbutton=true&startAt=95')
    expect(new URL(buildVidoraUrl({ type: 'tv', id: 1396 })).pathname).toBe('/tv/1396/1/1')
  })

  it('refuses anime (needs MyAnimeList ids)', () => {
    expect(() => buildVidoraUrl({ type: 'anime', id: 21, episode: 1 })).toThrow()
  })

  it('sends PLAYER_EVENT objects the vidy parser already reads', () => {
    const msg = { type: 'PLAYER_EVENT', data: { event: 'timeupdate', currentTime: 30, duration: 3000, tmdbId: 1396, mediaType: 'tv', season: 1, episode: 2 } }
    expect(parsePlayerMessage(msg)).toEqual({ event: 'timeupdate', currentTime: 30, duration: 3000, season: 1, episode: 2 })
  })
})
