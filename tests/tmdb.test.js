import { describe, it, expect } from 'vitest'
import { tmdbRequest } from '../src/api/tmdb.js'

const readToken = 'eyJhbGciOiJIUzI1NiJ9.' + 'a'.repeat(200) + '.sig'
const apiKey = '0123456789abcdef0123456789abcdef'

describe('tmdbRequest', () => {
  it('sends a read access token as a Bearer header', () => {
    const { url, headers } = tmdbRequest('/trending/movie/week', {}, readToken)
    expect(url).toBe('https://api.themoviedb.org/3/trending/movie/week')
    expect(headers.Authorization).toBe(`Bearer ${readToken}`)
  })

  it('sends a 32-character v3 API key as the api_key parameter', () => {
    const { url, headers } = tmdbRequest('/trending/movie/week', {}, apiKey)
    expect(url).toContain(`api_key=${apiKey}`)
    expect(headers.Authorization).toBeUndefined()
  })

  it('url-encodes query parameters', () => {
    const { url } = tmdbRequest('/search/movie', { query: 'a b' }, readToken)
    expect(url).toBe('https://api.themoviedb.org/3/search/movie?query=a+b')
  })

  it('trims whitespace around the token', () => {
    const { headers } = tmdbRequest('/x', {}, `  ${readToken}\n`)
    expect(headers.Authorization).toBe(`Bearer ${readToken}`)
  })
})

import { browseRequest, toPage } from '../src/api/tmdb.js'

describe('browseRequest', () => {
  it('uses trending when no genre is chosen', () => {
    expect(browseRequest('movie', undefined, 2)).toEqual({ path: '/trending/movie/week', params: { page: '2' } })
  })

  it('uses discover sorted by popularity for a genre', () => {
    expect(browseRequest('tv', '18', 3)).toEqual({
      path: '/discover/tv',
      params: { with_genres: '18', sort_by: 'popularity.desc', include_adult: 'false', page: '3' },
    })
  })
})

describe('toPage', () => {
  const results = [{ id: 1, title: 'A' }]

  it('normalizes results and reports more pages', () => {
    expect(toPage({ page: 1, total_pages: 3, results }, 'movie')).toEqual({
      cards: [expect.objectContaining({ type: 'movie', id: 1, title: 'A' })],
      page: 1,
      hasMore: true,
    })
  })

  it('reports no more on the last page', () => {
    expect(toPage({ page: 3, total_pages: 3, results }, 'movie').hasMore).toBe(false)
  })

  it('stops at page 500, which is the most TMDB will serve', () => {
    expect(toPage({ page: 500, total_pages: 1200, results }, 'movie').hasMore).toBe(false)
  })
})
