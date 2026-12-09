import { describe, it, expect } from 'vitest'
import {
  SERVERS, serverChoices, serverOf, playerSource, parseServerMessage, resumePosition, MIN_RESUME_SECONDS,
} from '../src/lib/servers.js'
import { createServerPref } from '../src/stores/server.js'

const memoryStorage = () => {
  const data = {}
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v) }, data }
}

describe('server list', () => {
  it('offers vidy first, then the backups', () => {
    expect(SERVERS.map((s) => s.key)).toEqual(['vidy', 'vidrift', 'vidora'])
    expect(SERVERS.map((s) => s.label)).toEqual(['Vidy', 'VidRift', 'Vidora'])
  })

  it('leaves Vidora out for anime', () => {
    expect(serverChoices('movie').map((s) => s.key)).toEqual(['vidy', 'vidrift', 'vidora'])
    expect(serverChoices('tv').map((s) => s.key)).toEqual(['vidy', 'vidrift', 'vidora'])
    expect(serverChoices('anime').map((s) => s.key)).toEqual(['vidy', 'vidrift'])
  })

  it('treats unknown keys as vidy', () => {
    expect(serverOf('vidrift')).toBe('vidrift')
    expect(serverOf('nope')).toBe('vidy')
    expect(serverOf(null)).toBe('vidy')
  })
})

describe('playerSource', () => {
  it('passes the start time in the url for vidy and vidora', () => {
    expect(playerSource({ server: 'vidy', type: 'movie', id: 550, resumeAt: 90.5 }))
      .toEqual({ server: 'vidy', url: 'https://vidy.st/movie/550?color=8B5CF6&progress=90&autoplay=true', resumeAt: 90.5 })
    expect(playerSource({ server: 'vidora', type: 'tv', id: 1396, season: 2, episode: 3, resumeAt: 90.5 }).url)
      .toBe('https://vidora.ac/tv/1396/2/3?primaryColor=8B5CF6&autoplay=true&nextbutton=true&startAt=90')
  })

  it('keeps vidrift urls clean (it resumes by message)', () => {
    expect(playerSource({ server: 'vidrift', type: 'tv', id: 1396, season: 1, episode: 4, resumeAt: 300 }))
      .toEqual({ server: 'vidrift', url: 'https://embed.vidrift.net/embed/tv/1396/1/4?brandColor=8B5CF6&hide=lock', resumeAt: 300 })
  })

  it('falls back to vidy for anime on Vidora', () => {
    const source = playerSource({ server: 'vidora', type: 'anime', id: 21, episode: 5, resumeAt: 0 })
    expect(source.server).toBe('vidy')
    expect(source.url).toBe('https://vidy.st/anime/21/5?color=8B5CF6&autoplay=true&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true')
  })
})

describe('parseServerMessage', () => {
  it('reads VidRift objects', () => {
    expect(parseServerMessage({ type: 'vidrift:progress', currentTime: 12, duration: 100, season: 1, episode: 2 }))
      .toEqual({ event: 'timeupdate', currentTime: 12, duration: 100, season: 1, episode: 2 })
  })

  it('still reads vidy strings and Vidora objects', () => {
    expect(parseServerMessage('{"type":"PLAYER_EVENT","data":{"event":"pause","currentTime":5,"duration":9}}'))
      .toEqual({ event: 'pause', currentTime: 5, duration: 9 })
    expect(parseServerMessage({ type: 'PLAYER_EVENT', data: { event: 'seeked', currentTime: 7, duration: 9 } }))
      .toEqual({ event: 'seeked', currentTime: 7, duration: 9 })
    expect(parseServerMessage({ type: 'MEDIA_DATA', data: {} })).toBeNull()
  })
})

describe('resumePosition', () => {
  const saved = { season: 1, episode: 2, currentTime: 300 }
  it('resumes the same episode past the minimum', () => {
    expect(MIN_RESUME_SECONDS).toBe(10)
    expect(resumePosition(saved, { season: 1, episode: 2 })).toBe(300)
    expect(resumePosition({ currentTime: 50 }, {})).toBe(50)
  })

  it('starts over for another episode, a short time or nothing saved', () => {
    expect(resumePosition(saved, { season: 1, episode: 3 })).toBe(0)
    expect(resumePosition({ ...saved, currentTime: 10 }, { season: 1, episode: 2 })).toBe(0)
    expect(resumePosition(undefined, {})).toBe(0)
  })
})

describe('createServerPref', () => {
  it('defaults to vidy and remembers the choice', () => {
    const storage = memoryStorage()
    const pref = createServerPref(storage)
    expect(pref.state.current).toBe('vidy')
    pref.set('vidrift')
    expect(pref.state.current).toBe('vidrift')
    expect(createServerPref(storage).state.current).toBe('vidrift')
    expect(storage.data['sinehan:server']).toBe('vidrift')
  })

  it('ignores unknown stored values', () => {
    const storage = memoryStorage()
    storage.setItem('sinehan:server', 'gone')
    expect(createServerPref(storage).state.current).toBe('vidy')
  })

  it('keeps working when storage is missing or throws', () => {
    expect(createServerPref(undefined).state.current).toBe('vidy')
    const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('full') } }
    const pref = createServerPref(broken)
    pref.set('vidora')
    expect(pref.state.current).toBe('vidora')
  })
})

describe('serverFor', () => {
  it('is the server that will actually play this type', async () => {
    const { serverFor } = await import('../src/lib/servers.js')
    expect(serverFor('vidora', 'anime')).toBe('vidy')
    expect(serverFor('vidrift', 'anime')).toBe('vidrift')
    expect(serverFor('vidora', 'tv')).toBe('vidora')
    expect(serverFor('gone', 'movie')).toBe('vidy')
  })
})
