import { fromAnilist } from './normalize.js'

const ENDPOINT = 'https://graphql.anilist.co'

const MEDIA_FIELDS = `
  id
  title { english romaji }
  coverImage { large }
  bannerImage
  seasonYear
  averageScore
  description
  genres
  episodes
  status
  nextAiringEpisode { episode }
`

async function gql(query, variables = {}) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`AniList request failed (${res.status})`)
  const json = await res.json()
  if (json.errors?.length) throw new Error(json.errors[0].message || 'AniList error')
  return json.data
}

/** Number of episodes that can be watched now. */
export function animeEpisodeCount(media) {
  if (media.nextAiringEpisode?.episode) return Math.max(0, media.nextAiringEpisode.episode - 1)
  if (media.episodes) return media.episodes
  return media.status === 'NOT_YET_RELEASED' ? 0 : 1
}

const PAGE_QUERY = `
  query ($search: String, $sort: [MediaSort], $genre: String, $page: Int) {
    Page(page: $page, perPage: 20) {
      pageInfo { currentPage hasNextPage }
      media(type: ANIME, isAdult: false, search: $search, genre: $genre, sort: $sort) { ${MEDIA_FIELDS} }
    }
  }
`

export function animePage(pageData) {
  return {
    cards: (pageData.media || []).map(fromAnilist),
    page: pageData.pageInfo?.currentPage ?? 1,
    hasMore: !!pageData.pageInfo?.hasNextPage,
  }
}

export async function browseAnime({ genre, page = 1 } = {}) {
  const sort = genre ? ['POPULARITY_DESC'] : ['TRENDING_DESC']
  const data = await gql(PAGE_QUERY, { sort, genre: genre || null, page })
  return animePage(data.Page)
}

export async function getTrendingAnime() {
  return (await browseAnime()).cards
}

export async function searchAnime(query, page = 1) {
  if (!query || !query.trim()) return { cards: [], page: 1, hasMore: false }
  const data = await gql(PAGE_QUERY, { search: query.trim(), sort: ['SEARCH_MATCH'], page })
  return animePage(data.Page)
}

let animeGenres
export function getAnimeGenres() {
  animeGenres ??= gql('query { GenreCollection }')
    .then((data) => data.GenreCollection.filter((g) => g !== 'Hentai').map((g) => ({ id: g, name: g })))
    .catch((err) => {
      animeGenres = undefined
      throw err
    })
  return animeGenres
}

export async function getAnime(id) {
  const data = await gql(`query ($id: Int) { Media(id: $id, type: ANIME) { ${MEDIA_FIELDS} } }`, { id: Number(id) })
  const media = data.Media
  return { ...fromAnilist(media), genres: media.genres || [], episodeCount: animeEpisodeCount(media) }
}
