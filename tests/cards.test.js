import { describe, it, expect } from 'vitest'
import { mergeCards } from '../src/lib/cards.js'

const c = (type, id) => ({ type, id, title: `${type}${id}` })

describe('mergeCards', () => {
  it('appends new cards after existing ones', () => {
    expect(mergeCards([c('movie', 1)], [c('movie', 2)]).map((x) => x.id)).toEqual([1, 2])
  })

  it('drops cards that are already in the list', () => {
    expect(mergeCards([c('movie', 1), c('movie', 2)], [c('movie', 2), c('movie', 3)]).map((x) => x.id)).toEqual([1, 2, 3])
  })

  it('keeps same id with a different type', () => {
    expect(mergeCards([c('movie', 1)], [c('tv', 1)])).toHaveLength(2)
  })

  it('drops duplicates inside the incoming page too', () => {
    expect(mergeCards([], [c('tv', 5), c('tv', 5)])).toHaveLength(1)
  })
})
