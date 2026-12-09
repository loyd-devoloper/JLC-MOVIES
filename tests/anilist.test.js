import { describe, it, expect } from 'vitest'
import { animeEpisodeCount } from '../src/api/anilist.js'

describe('animeEpisodeCount', () => {
  it('counts only aired episodes while airing', () => {
    expect(animeEpisodeCount({ episodes: 12, nextAiringEpisode: { episode: 6 } })).toBe(5)
  })

  it('uses the total when finished', () => {
    expect(animeEpisodeCount({ episodes: 24 })).toBe(24)
  })

  it('returns 0 for an unreleased anime', () => {
    expect(animeEpisodeCount({ episodes: null, status: 'NOT_YET_RELEASED' })).toBe(0)
  })

  it('assumes one episode when the count is unknown', () => {
    expect(animeEpisodeCount({ episodes: null, status: 'FINISHED' })).toBe(1)
  })
})

import { animePage } from '../src/api/anilist.js'

describe('animePage', () => {
  it('normalizes media and reads pageInfo', () => {
    const page = animePage({ pageInfo: { currentPage: 2, hasNextPage: true }, media: [{ id: 21, title: { romaji: 'One Piece' } }] })
    expect(page.page).toBe(2)
    expect(page.hasMore).toBe(true)
    expect(page.cards[0]).toEqual(expect.objectContaining({ type: 'anime', id: 21, title: 'One Piece' }))
  })

  it('reports no more pages at the end', () => {
    expect(animePage({ pageInfo: { currentPage: 9, hasNextPage: false }, media: [] }).hasMore).toBe(false)
  })
})
