# Sinehan

Personal na web app (Vue 3 + Vite) para mag-browse, maghanap at manood ng
movies, TV shows at anime gamit ang [vidy.st](https://www.vidy.st/#docs) embed player.

- **Movies at TV:** data mula sa [TMDB](https://www.themoviedb.org/) (kailangan ng libreng token)
- **Anime:** data mula sa [AniList](https://anilist.co/) (walang key)
- **Continue Watching** at **My List:** naka-save sa browser (localStorage), walang login
- **Backup servers:** Vidy (default), [VidRift](https://vidrift.net/) at [Vidora](https://vidora.ac/)

> Para sa personal na gamit lang. Hindi sinasabi ng vidy.st, VidRift o Vidora kung saan
> galing ang mga stream nila, kaya huwag itong i-host nang public.

## Servers

Kapag ayaw mag-play ng isa, pumili ng iba sa **Server** chips: sa Details page (bago
manood) o sa itaas ng player (habang nanonood). Tatandaan ang huling napili.

- Sa paglipat habang nanonood, itutuloy sa parehong oras (sine-save muna ang progress).
- Walang Vidora para sa anime (MyAnimeList ids ang kailangan nito, AniList ang gamit natin),
  kaya Vidy ang gagamitin doon kahit Vidora ang huling napili.
- VidRift: walang start-time sa URL, kaya kapag na-load na ang video saka ito pinapatalon sa
  dating oras (nasa parent page ang utos).
- Walang download / offline.

## Setup

```bash
npm install
cp .env.example .env
```

Kunin ang token: themoviedb.org → **Settings → API** → kopyahin ang
**API Read Access Token**, at ilagay sa `.env`:

```
VITE_TMDB_TOKEN=eyJhbGciOi...
```

(Gumagana rin ang 32-character na "API Key".)

## Patakbuhin

```bash
npm run dev        # http://localhost:5173
```

I-restart ang `npm run dev` kapag binago ang `.env`.

## I-build

```bash
npm run build      # gagawa ng dist/
npm run preview    # silipin ang build
```

Gumagana ang `dist/` kahit saang folder i-serve (hal. Apache sa
`http://localhost/movies/dist/`) dahil hash routing (`#/movie/123`) at
relative paths (`base: './'`) ang gamit. Paalala: naka-embed ang TMDB token
sa build, kaya huwag itong i-publish.

## Tests

```bash
npm test
```

## Paano gumagana

| File | Gawain |
| --- | --- |
| `src/lib/vidy.js` | Gumagawa ng vidy.st player URL; binabasa ang progress events ng player |
| `src/lib/vidrift.js`, `src/lib/vidora.js` | URL ng backup servers; VidRift events at resume |
| `src/lib/servers.js`, `src/stores/server.js` | Listahan ng servers, aling URL ang ilo-load, naaalalang pili |
| `src/lib/playback.js` | Huling oras na nakita, para sa paglipat ng server |
| `src/lib/episodes.js` | Alamin ang susunod na episode (hindi lalampas sa huling umere) |
| `src/stores/library.js` | Continue Watching + My List sa localStorage |
| `src/api/tmdb.js`, `src/api/anilist.js` | Kuha ng data para sa movies/TV at anime |
| `src/views/*` | Home, Search, Details, Watch pages |
