const IMAGE_BASE = 'https://image.tmdb.org/t/p'

export function tmdbImage(path, size) {
  return path ? `${IMAGE_BASE}/${size}${path}` : null
}

const roundRating = (value) => (value > 0 ? Math.round(value * 10) / 10 : null)

export function fromTmdb(item, type) {
  return {
    type,
    id: item.id,
    title: item.title ?? item.name ?? '',
    poster: tmdbImage(item.poster_path, 'w342'),
    backdrop: tmdbImage(item.backdrop_path, 'w1280'),
    year: (item.release_date || item.first_air_date || '').slice(0, 4),
    rating: roundRating(item.vote_average),
    overview: item.overview || '',
  }
}

const ENTITIES = { '&amp;': '&', '&quot;': '"', '&#039;': "'", '&#39;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' }

export function stripHtml(html) {
  return (html || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|quot|#0?39|lt|gt|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, ' ')
    .trim()
}

export function fromAnilist(media) {
  return {
    type: 'anime',
    id: media.id,
    title: media.title?.english || media.title?.romaji || '',
    poster: media.coverImage?.large || null,
    backdrop: media.bannerImage || null,
    year: media.seasonYear ? String(media.seasonYear) : '',
    rating: media.averageScore ? roundRating(media.averageScore / 10) : null,
    overview: stripHtml(media.description),
  }
}
