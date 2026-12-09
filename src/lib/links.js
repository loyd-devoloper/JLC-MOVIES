/** Route to the player for a saved progress entry or a chosen episode. */
export function watchPath({ type, id, season, episode }) {
  if (type === 'tv') return `/watch/tv/${id}/${season || 1}/${episode || 1}`
  if (type === 'anime') return `/watch/anime/${id}/${episode || 1}`
  return `/watch/movie/${id}`
}

/** Short label like "S1·E3", "Ep 4" or "" for movies. */
export function episodeLabel({ type, season, episode }) {
  if (type === 'tv') return `S${season || 1}·E${episode || 1}`
  if (type === 'anime') return `Ep ${episode || 1}`
  return ''
}
