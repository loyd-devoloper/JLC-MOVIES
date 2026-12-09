import { describe, it, expect } from 'vitest'
import { nextTvEpisode, nextAnimeEpisode } from '../src/lib/episodes.js'

const seasons = [
  { season_number: 0, episode_count: 5 },
  { season_number: 1, episode_count: 7 },
  { season_number: 2, episode_count: 13 },
]

describe('nextTvEpisode', () => {
  it('moves to the next episode in the same season', () => {
    expect(nextTvEpisode({ season: 1, episode: 3 }, seasons, null)).toEqual({ season: 1, episode: 4 })
  })

  it('moves to the next regular season, skipping specials', () => {
    expect(nextTvEpisode({ season: 1, episode: 7 }, seasons, null)).toEqual({ season: 2, episode: 1 })
  })

  it('returns null after the final episode', () => {
    expect(nextTvEpisode({ season: 2, episode: 13 }, seasons, null)).toBeNull()
  })

  it('never advances past the last aired episode', () => {
    const lastAired = { season: 2, episode: 5 }
    expect(nextTvEpisode({ season: 2, episode: 5 }, seasons, lastAired)).toBeNull()
    expect(nextTvEpisode({ season: 2, episode: 4 }, seasons, lastAired)).toEqual({ season: 2, episode: 5 })
  })
})

describe('nextAnimeEpisode', () => {
  it('returns the following episode', () => {
    expect(nextAnimeEpisode(3, 12)).toEqual({ episode: 4 })
  })

  it('returns null at the last episode', () => {
    expect(nextAnimeEpisode(12, 12)).toBeNull()
  })
})
