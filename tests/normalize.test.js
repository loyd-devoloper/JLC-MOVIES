import { describe, it, expect } from 'vitest'
import { fromTmdb, fromAnilist, tmdbImage } from '../src/api/normalize.js'

describe('fromTmdb', () => {
  it('normalizes a movie', () => {
    const item = { id: 1, title: 'A', poster_path: '/p.jpg', backdrop_path: null, release_date: '2024-05-01', vote_average: 7.46, overview: 'o' }
    expect(fromTmdb(item, 'movie')).toEqual({
      type: 'movie', id: 1, title: 'A', poster: 'https://image.tmdb.org/t/p/w342/p.jpg', backdrop: null, year: '2024', rating: 7.5, overview: 'o',
    })
  })

  it('normalizes a tv show using name and first_air_date', () => {
    const card = fromTmdb({ id: 2, name: 'Show', first_air_date: '2008-01-20', backdrop_path: '/b.jpg', vote_average: 8.9 }, 'tv')
    expect(card.title).toBe('Show')
    expect(card.year).toBe('2008')
    expect(card.backdrop).toBe('https://image.tmdb.org/t/p/w1280/b.jpg')
    expect(card.poster).toBeNull()
    expect(card.overview).toBe('')
  })

  it('treats a zero rating as no rating and a missing date as no year', () => {
    const card = fromTmdb({ id: 3, title: 'New', vote_average: 0 }, 'movie')
    expect(card.rating).toBeNull()
    expect(card.year).toBe('')
  })
})

describe('tmdbImage', () => {
  it('returns null without a path', () => {
    expect(tmdbImage(null, 'w342')).toBeNull()
  })
})

describe('fromAnilist', () => {
  it('normalizes an anime and strips html from the description', () => {
    const media = {
      id: 21, title: { english: null, romaji: 'One Piece' }, coverImage: { large: 'c.jpg' }, bannerImage: 'b.jpg',
      seasonYear: 1999, averageScore: 87, description: '<b>Hi</b><br>there',
    }
    expect(fromAnilist(media)).toEqual({
      type: 'anime', id: 21, title: 'One Piece', poster: 'c.jpg', backdrop: 'b.jpg', year: '1999', rating: 8.7, overview: 'Hi there',
    })
  })

  it('prefers the english title and tolerates missing fields', () => {
    const card = fromAnilist({ id: 5, title: { english: 'Eng', romaji: 'Rom' } })
    expect(card.title).toBe('Eng')
    expect(card.poster).toBeNull()
    expect(card.rating).toBeNull()
    expect(card.year).toBe('')
    expect(card.overview).toBe('')
  })
})
