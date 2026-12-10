import { describe, it, expect } from 'vitest'
import { buildBingeUrl, parseBingeMessage, createBingeResume, BINGE_ORIGIN } from '../src/lib/bingeapi.js'

describe('buildBingeUrl', () => {
  it('builds a movie url with color and its own resume off', () => {
    expect(buildBingeUrl({ type: 'movie', id: 550 })).toBe('https://bingeapi.st/embed/movie/550?color=8B5CF6&resume=0')
    expect(BINGE_ORIGIN).toBe('https://bingeapi.st')
  })

  it('hides the in-player episode list and next button for tv', () => {
    expect(buildBingeUrl({ type: 'tv', id: 1396, season: 2, episode: 3 }))
      .toBe('https://bingeapi.st/embed/tv/1396/2/3?color=8B5CF6&resume=0&episodes=0&next=0')
    expect(new URL(buildBingeUrl({ type: 'tv', id: 1396 })).pathname).toBe('/embed/tv/1396/1/1')
  })

  it('refuses anime (TMDB and IMDb ids only)', () => {
    expect(() => buildBingeUrl({ type: 'anime', id: 21, episode: 1 })).toThrow()
  })
})

const msg = (event, info = null) => ({ source: 'bingeapi_player', event, info })

describe('parseBingeMessage', () => {
  it('maps time and seek to timed events', () => {
    expect(parseBingeMessage(msg('time', 61.5))).toEqual({ event: 'timeupdate', currentTime: 61.5, duration: 0 })
    expect(parseBingeMessage(msg('seek', 300))).toEqual({ event: 'seeked', currentTime: 300, duration: 0 })
  })

  it('reports the length as a duration-only event', () => {
    expect(parseBingeMessage(msg('duration', 8348))).toEqual({ event: 'duration', currentTime: 0, duration: 8348 })
    expect(parseBingeMessage(msg('duration', 0))).toBeNull()
  })

  it('passes play and ended, drops pause (it has no time)', () => {
    expect(parseBingeMessage(msg('play'))).toEqual({ event: 'play', currentTime: 0, duration: 0 })
    expect(parseBingeMessage(msg('ended'))).toEqual({ event: 'ended', currentTime: 0, duration: 0 })
    expect(parseBingeMessage(msg('pause'))).toBeNull()
  })

  it('ignores other events, timed events without a time and other sources', () => {
    expect(parseBingeMessage(msg('volume', 0.5))).toBeNull()
    expect(parseBingeMessage(msg('time'))).toBeNull()
    expect(parseBingeMessage({ source: 'other', event: 'time', info: 5 })).toBeNull()
    expect(parseBingeMessage(null)).toBeNull()
    expect(parseBingeMessage('time')).toBeNull()
  })
})

describe('createBingeResume', () => {
  const setup = (at) => {
    const sent = []
    return { sent, resume: createBingeResume(at, (m) => sent.push(m)) }
  }
  const seeks = (sent) => sent.map((m) => m.value)

  it('seeks once, after the player reports a duration', () => {
    const { sent, resume } = setup(174.6)
    resume.onMessage(msg('serverchange', 'Sirius'))
    resume.onMessage(msg('duration', 0))
    expect(sent).toEqual([])
    resume.onMessage(msg('duration', 2000))
    resume.onMessage(msg('time', 3))
    expect(sent).toEqual([{ source: 'bingeapi_player_command', command: 'seek', value: 174 }])
  })

  it('also seeks on the first time event', () => {
    const { sent, resume } = setup(100)
    resume.onMessage(msg('time', 0))
    expect(sent).toEqual([{ source: 'bingeapi_player_command', command: 'seek', value: 100 }])
  })

  it('goes back to the last time when the player falls back to another of its servers', () => {
    // As logged on the emulator: Sirius failed mid-film and Markab started over at 0.
    const { sent, resume } = setup(552)
    resume.onMessage(msg('serverchange', 'Sirius'))
    resume.onMessage(msg('duration', 6121.4))
    resume.onMessage(msg('time', 552.24))
    resume.onMessage(msg('time', 553.34))
    resume.onMessage(msg('error', 'Sirius failed (network)'))
    resume.onMessage(msg('serverchange', 'Markab'))
    resume.onMessage(msg('time', 0))
    resume.onMessage(msg('time', 0.4))
    expect(seeks(sent)).toEqual([552, 553])
  })

  it('does that too when it started from the beginning', () => {
    const { sent, resume } = setup(0)
    resume.onMessage(msg('serverchange', 'Sirius'))
    resume.onMessage(msg('duration', 2000))
    resume.onMessage(msg('time', 0.5))
    expect(sent).toEqual([])
    resume.onMessage(msg('time', 95.8))
    resume.onMessage(msg('serverchange', 'Markab'))
    resume.onMessage(msg('duration', 2000))
    expect(seeks(sent)).toEqual([95])
  })

  it('does nothing at or below 10 seconds or for other messages', () => {
    const { sent, resume } = setup(10)
    resume.onMessage(msg('duration', 2000))
    resume.onMessage(msg('time', 9))
    resume.onMessage(msg('serverchange', 'Markab'))
    resume.onMessage(msg('time', 0))
    const other = setup(100)
    other.resume.onMessage({ type: 'vidrift:state', duration: 2000 })
    expect(sent).toEqual([])
    expect(other.sent).toEqual([])
  })
})
