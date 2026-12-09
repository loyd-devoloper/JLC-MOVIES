/**
 * Next episode of a TV show, or null when the current one is the last
 * (or the last one that has aired).
 */
export function nextTvEpisode(pos, seasons, lastAired) {
  const regular = (seasons || [])
    .filter((s) => s.season_number > 0 && s.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number)

  const index = regular.findIndex((s) => s.season_number === pos.season)
  if (index === -1) return null

  let next = null
  if (pos.episode < regular[index].episode_count) {
    next = { season: pos.season, episode: pos.episode + 1 }
  } else if (index + 1 < regular.length) {
    next = { season: regular[index + 1].season_number, episode: 1 }
  }

  if (next && lastAired) {
    const afterLastAired =
      next.season > lastAired.season ||
      (next.season === lastAired.season && next.episode > lastAired.episode)
    if (afterLastAired) return null
  }
  return next
}

export function nextAnimeEpisode(episode, count) {
  return episode < count ? { episode: episode + 1 } : null
}
