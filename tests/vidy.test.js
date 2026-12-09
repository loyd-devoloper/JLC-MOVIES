import { describe, it, expect } from 'vitest'
import { buildEmbedUrl, parsePlayerMessage } from '../src/lib/vidy.js'

describe('buildEmbedUrl', () => {
  it('builds a movie url with the default accent color', () => {
    expect(buildEmbedUrl({ type: 'movie', id: 315162 })).toBe('https://vidy.st/movie/315162?color=8B5CF6')
  })

  it('adds floored progress and autoplay', () => {
    expect(buildEmbedUrl({ type: 'movie', id: 315162, progress: 90.7, autoplay: true }))
      .toBe('https://vidy.st/movie/315162?color=8B5CF6&progress=90&autoplay=true')
  })

  it('builds a tv url with episode controls', () => {
    expect(buildEmbedUrl({ type: 'tv', id: 1396, season: 2, episode: 3 }))
      .toBe('https://vidy.st/tv/1396/2/3?color=8B5CF6&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true')
  })

  it('defaults tv season and episode to 1', () => {
    expect(new URL(buildEmbedUrl({ type: 'tv', id: 1396 })).pathname).toBe('/tv/1396/1/1')
  })

  it('builds an anime url and normalizes the color', () => {
    expect(buildEmbedUrl({ type: 'anime', id: 21, episode: 5, color: '#ffffff' }))
      .toBe('https://vidy.st/anime/21/5?color=FFFFFF&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true')
  })

  it('omits zero or negative progress', () => {
    expect(buildEmbedUrl({ type: 'movie', id: 1, progress: 0 })).toBe('https://vidy.st/movie/1?color=8B5CF6')
    expect(buildEmbedUrl({ type: 'movie', id: 1, progress: -5 })).toBe('https://vidy.st/movie/1?color=8B5CF6')
  })
})

describe('parsePlayerMessage', () => {
  it('unwraps a PLAYER_EVENT envelope', () => {
    const raw = '{"type":"PLAYER_EVENT","data":{"event":"timeupdate","currentTime":12.5,"duration":100,"season":1,"episode":2}}'
    expect(parsePlayerMessage(raw)).toEqual({ event: 'timeupdate', currentTime: 12.5, duration: 100, season: 1, episode: 2 })
  })

  it('accepts a flat payload and coerces numbers', () => {
    expect(parsePlayerMessage('{"event":"pause","currentTime":"30","duration":"60"}'))
      .toEqual({ event: 'pause', currentTime: 30, duration: 60 })
  })

  it('accepts a non-string object payload', () => {
    expect(parsePlayerMessage({ event: 'ended', currentTime: 5, duration: 5 }))
      .toEqual({ event: 'ended', currentTime: 5, duration: 5 })
  })

  it.each([
    ['MEDIA_DATA', '{"type":"MEDIA_DATA","data":"x"}'],
    ['non-json string', 'not json'],
    ['unknown event', '{"event":"weird"}'],
    ['number', 42],
    ['null', null],
    ['empty object', {}],
  ])('ignores %s', (_, raw) => {
    expect(parsePlayerMessage(raw)).toBeNull()
  })
})

// Real payloads captured from vidy.st: a second event shape uses "timestamp" instead of "currentTime".
describe('parsePlayerMessage with real vidy.st payloads', () => {
  it('reads the timestamp shape', () => {
    const raw = '{"type":"PLAYER_EVENT","data":{"event":"timeupdate","timestamp":11.568079,"duration":2096.344,"progress":0.5518,"type":"tv","id":"294607","season":1,"episode":1}}'
    expect(parsePlayerMessage(raw)).toEqual({ event: 'timeupdate', currentTime: 11.568079, duration: 2096.344, season: 1, episode: 1 })
  })

  it('reads the currentTime shape', () => {
    const raw = '{"type":"PLAYER_EVENT","data":{"event":"timeupdate","currentTime":11.568079,"duration":2096,"id":"294607","mediaType":"tv","season":1,"episode":1}}'
    expect(parsePlayerMessage(raw)).toEqual({ event: 'timeupdate', currentTime: 11.568079, duration: 2096, season: 1, episode: 1 })
  })

  it.each(['timeupdate', 'pause', 'seeked'])('ignores %s without a time', (event) => {
    expect(parsePlayerMessage(`{"type":"PLAYER_EVENT","data":{"event":"${event}","duration":100}}`)).toBeNull()
  })

  it('keeps play and ended without a time', () => {
    expect(parsePlayerMessage('{"event":"ended","duration":100}')?.event).toBe('ended')
    expect(parsePlayerMessage('{"type":"PLAYER_EVENT","data":{"event":"play","timestamp":0,"duration":2096.3,"progress":0}}')?.event).toBe('play')
  })
})
