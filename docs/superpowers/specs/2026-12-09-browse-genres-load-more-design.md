# Sinehan — Genres + Load more (design)

Date: 2026-12-09 · Status: approved by user ("tuloy")

## Intent
Lists stop at 20 items and there is no way to browse by category. Add genre
browsing and a Load more button.

## Decided (shown to and approved by user)
- Genre chips on the Movies / TV / Anime pages (`/search?type=…`): **All** = Trending;
  a genre = most popular in that genre. Genre in URL (`&genre=28`, anime uses the name).
- Genre lists from TMDB `/genre/{type}/list` and AniList `GenreCollection` (minus adult "Hentai").
- **Load more** button under every grid (browse + search results), 20 per click, hidden at the end.
- Genre chips hidden while a search query is active (TMDB search can't filter by genre).
- Home Trending rows get a "See all →" link to the full list.
- No sort options (offered, not requested).

## Approaches
1. **Load more button** — chosen: simple, footer reachable, light on phones.
2. Infinite scroll — smoother, but footer unreachable and heavier on phones.

## Builder's calls
- TMDB never serves past page 500 → `hasMore` capped at 500.
- Trending/discover pages can repeat titles across pages → merged lists are de-duplicated by type+id.
- A failed Load more keeps the cards already shown and offers retry.
