# Genres + Load more Implementation Plan

> Execution: native (user's earlier choice), TDD for pure logic, verified by build + Playwright E2E.

**Spec:** `docs/superpowers/specs/2026-12-09-browse-genres-load-more-design.md`

`Page = { cards: Card[], page: number, hasMore: boolean }`

### Task 1: Paged API + helpers (TDD)
- `src/lib/cards.js`: `mergeCards(existing: Card[], incoming: Card[]) -> Card[]` (append, drop duplicates by `type-id`).
- `src/api/tmdb.js`: `browseRequest(type, genre, page) -> { path, params }` (genre → `/discover/{type}` with `with_genres`, `sort_by: 'popularity.desc'`, `include_adult: 'false'`, `page`; else `/trending/{type}/week` with `page`);
  `toPage(data, type) -> Page` (`hasMore = page < min(total_pages, 500)`);
  `browseTmdb(type, { genre, page }) -> Promise<Page>`; `searchTmdb(type, query, page = 1) -> Promise<Page>`;
  `getGenres(type) -> Promise<{id, name}[]>` (cached); `getTrending(type)` still returns `Card[]`.
- `src/api/anilist.js`: `animePage(pageData) -> Page` (from `pageInfo.currentPage/hasNextPage`);
  `browseAnime({ genre, page }) -> Promise<Page>` (genre → `POPULARITY_DESC`, else `TRENDING_DESC`);
  `searchAnime(query, page = 1) -> Promise<Page>`; `getAnimeGenres() -> Promise<{id, name}[]>` (id = name, minus `Hentai`, cached);
  `getTrendingAnime()` still returns `Card[]`.
- Tests: `tests/cards.test.js`, additions to `tests/tmdb.test.js`, `tests/anilist.test.js`.

### Task 2: UI
- `SearchView.vue`: genre chips (when no query), heading per state, Load more button with loading/error/retry, uses `mergeCards`.
- `MediaRow.vue`: optional `to` prop → "See all →" link; `HomeView.vue` passes it for Trending rows.
- Verify: `npm run build`, `npx vitest run`, Playwright E2E (genre chip filters, Load more grows grid without duplicates, search Load more, See all link).
