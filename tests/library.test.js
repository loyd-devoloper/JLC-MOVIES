import { describe, it, expect } from 'vitest'
import { createLibrary } from '../src/stores/library.js'

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    map,
  }
}

const movie = { type: 'movie', id: 1, title: 'A', poster: null, currentTime: 30, duration: 100 }
const show = { type: 'tv', id: 2, title: 'B', poster: null, season: 1, episode: 2, currentTime: 10, duration: 100 }
const card = { type: 'movie', id: 9, title: 'Z', poster: null, backdrop: null, year: '2024', rating: 7, overview: '' }

describe('library progress', () => {
  it('saves progress and persists it', () => {
    const storage = fakeStorage()
    const lib = createLibrary(storage)
    lib.updateProgress(movie)
    const saved = lib.getProgress('movie', 1)
    expect(saved.currentTime).toBe(30)
    expect(saved.key).toBe('movie-1')
    expect(typeof saved.updatedAt).toBe('number')
    expect(JSON.parse(storage.map.get('sinehan:progress'))).toHaveLength(1)
  })

  it('keeps the most recently updated entry first, one entry per title', () => {
    const lib = createLibrary(fakeStorage())
    lib.updateProgress(movie)
    lib.updateProgress(show)
    expect(lib.state.progress[0].key).toBe('tv-2')
    lib.updateProgress({ ...movie, currentTime: 40 })
    expect(lib.state.progress).toHaveLength(2)
    expect(lib.state.progress[0].key).toBe('movie-1')
    expect(lib.state.progress[0].currentTime).toBe(40)
  })

  it('removes a title once 95% has been watched and nothing comes next', () => {
    const lib = createLibrary(fakeStorage())
    lib.updateProgress(movie)
    lib.updateProgress({ ...movie, currentTime: 96, duration: 100 })
    expect(lib.getProgress('movie', 1)).toBeUndefined()
  })

  it('advances to the next episode once 95% has been watched', () => {
    const lib = createLibrary(fakeStorage())
    lib.updateProgress({ ...show, currentTime: 96, duration: 100 }, { season: 1, episode: 3 })
    const saved = lib.getProgress('tv', 2)
    expect(saved.episode).toBe(3)
    expect(saved.season).toBe(1)
    expect(saved.currentTime).toBe(0)
  })

  it('removeProgress drops the entry', () => {
    const lib = createLibrary(fakeStorage())
    lib.updateProgress(movie)
    lib.removeProgress('movie', 1)
    expect(lib.state.progress).toEqual([])
  })
})

describe('library list', () => {
  it('toggles a card in and out of My List and persists it', () => {
    const storage = fakeStorage()
    const lib = createLibrary(storage)
    lib.toggleList(card)
    expect(lib.inList('movie', 9)).toBe(true)
    expect(JSON.parse(storage.map.get('sinehan:list'))).toHaveLength(1)
    lib.toggleList(card)
    expect(lib.inList('movie', 9)).toBe(false)
    expect(JSON.parse(storage.map.get('sinehan:list'))).toHaveLength(0)
  })
})

describe('library with bad stored data', () => {
  it.each([
    ['corrupt json', '{not json'],
    ['non-array json', '{"a":1}'],
  ])('starts empty when storage holds %s', (_, bad) => {
    const lib = createLibrary(fakeStorage({ 'sinehan:progress': bad, 'sinehan:list': bad }))
    expect(lib.state.progress).toEqual([])
    expect(lib.state.list).toEqual([])
  })

  it('starts empty when storage is unavailable', () => {
    const lib = createLibrary(undefined)
    expect(lib.state.progress).toEqual([])
    lib.updateProgress(movie)
    expect(lib.getProgress('movie', 1).currentTime).toBe(30)
  })
})
