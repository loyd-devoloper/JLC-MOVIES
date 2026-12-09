/** Append a new page of cards, skipping titles already shown. */
export function mergeCards(existing, incoming) {
  const seen = new Set(existing.map((c) => `${c.type}-${c.id}`))
  const merged = [...existing]
  for (const card of incoming) {
    const key = `${card.type}-${card.id}`
    if (seen.has(key)) continue
    seen.add(key)
    merged.push(card)
  }
  return merged
}
