import { buildEmbedUrl, parsePlayerMessage } from './vidy.js'
import { buildVidRiftUrl, parseVidRiftMessage } from './vidrift.js'
import { buildVidoraUrl } from './vidora.js'
import { buildBingeUrl, parseBingeMessage } from './bingeapi.js'
import { buildCineLiteUrl, parseCineLiteMessage } from './cinelite.js'

/** Embed players the app can use; vidy.st is the default, the others are backups. */
export const SERVERS = [
  { key: 'vidy', label: 'Vidy' },
  { key: 'vidrift', label: 'VidRift' },
  { key: 'vidora', label: 'Vidora' },
  { key: 'binge', label: 'BingeAPI' },
  { key: 'cinelite', label: 'CineLite' },
]

export const MIN_RESUME_SECONDS = 10

/** No anime on Vidora (needs MyAnimeList ids; the app uses AniList) or BingeAPI (movies and TV only). */
const NO_ANIME = new Set(['vidora', 'binge'])
const supports = (key, type) => !(NO_ANIME.has(key) && type === 'anime')

export const serverChoices = (type) => SERVERS.filter((s) => supports(s.key, type))

export const serverOf = (key) => (SERVERS.some((s) => s.key === key) ? key : 'vidy')

/** The server that will actually play this type: an unsupported pick falls back to vidy. */
export const serverFor = (key, type) => (supports(serverOf(key), type) ? serverOf(key) : 'vidy')

/** Saved time to start from, only when it is for this exact episode. */
export function resumePosition(saved, start) {
  if (!saved || !(saved.currentTime > MIN_RESUME_SECONDS)) return 0
  const same = saved.season === start?.season && saved.episode === start?.episode
  return same ? saved.currentTime : 0
}

/**
 * What the player loads. vidy.st, Vidora and CineLite take the start time in the URL; VidRift and
 * BingeAPI get it by message after loading. A server that can't play this type falls back to vidy
 * for this video only.
 */
export function playerSource({ server, type, id, season, episode, resumeAt = 0 }) {
  const actual = serverFor(server, type)
  const ref = { type, id, season, episode }
  let url
  if (actual === 'vidrift') url = buildVidRiftUrl(ref)
  else if (actual === 'vidora') url = buildVidoraUrl({ ...ref, startAt: resumeAt })
  else if (actual === 'binge') url = buildBingeUrl(ref)
  else if (actual === 'cinelite') url = buildCineLiteUrl({ ...ref, startAt: resumeAt })
  else url = buildEmbedUrl({ ...ref, progress: resumeAt, autoplay: true })
  return { server: actual, url, resumeAt }
}

/** Any server's postMessage payload → normalized player event, or null. */
export function parseServerMessage(raw) {
  if (raw && typeof raw === 'object') {
    if (String(raw.type).startsWith('vidrift:')) return parseVidRiftMessage(raw)
    if (raw.source === 'bingeapi_player') return parseBingeMessage(raw)
    if (raw.type === 'CINELITE_PLAYBACK_PROGRESS') return parseCineLiteMessage(raw)
  }
  return parsePlayerMessage(raw)
}
