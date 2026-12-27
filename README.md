# PopcornS

Pick up to five films you love and get matches that say why they fit.

**Live:** https://movie-recommender-system-chi-plum.vercel.app

## What it does

- **For you:** fill a bucket with favourites and get matches based on all of them, each with a reason ("Also directed by Christopher Nolan").
- **Browse:** filter 4,800 films by genre, decade, language, rating, director or actor. Filters live in the URL, so any view can be shared.
- **Film pages:** trailer, cast, similar films and link previews.
- **My list:** save films, mark them as watched, download the list. It stays in the browser; there are no accounts.
- **Search:** press `/` anywhere.

## How recommendations work

`generate_data.py` compares every pair of films on six separate signals and adds them up:

| Signal | Weight |
|---|---|
| Story keywords | 0.30 |
| Plot text | 0.24 |
| Genres | 0.24 |
| Title | 0.08 |
| Director | 0.07 |
| Cast (top 5) | 0.07 |

Well-rated, widely seen films get a small boost, and films with fewer than 50 votes are never recommended. With several favourites, a film's scores against each one are added together. Results are computed ahead of time, so the site needs no Python server.

Compared with the original model (one bag of words, plain cosine similarity), looking at each film's top 10:

| | Original | Now |
|---|---|---|
| Films from the same series that are found | 77.8% | 93.5% |
| Picks with fewer than 50 votes | 30.5% | 0% |
| Average rating of picks | 5.99 | 6.75 |
| Different films recommended | 4,585 | 3,576 |

The series figure is 86.6% when titles are ignored. These are stand-ins for quality, since the dataset has no user histories to test against. Recommending fewer distinct films is the cost of leaving out obscure ones. Reproduce the numbers with `python generate_data.py --eval`.

## Run it

```bash
git clone https://github.com/RohitManvar/PopcornS.git
cd PopcornS/frontend
npm install
cp .env.example .env.local   # add your TMDB key
npm run dev
```

`TMDB_KEY` is a free [TMDB API key](https://www.themoviedb.org/settings/api). Without it the site works, but has no posters, backdrops or trailers.

To rebuild the recommendation data:

```bash
pip install pandas scikit-learn
python generate_data.py
```

## Deploy

On Vercel, set the root directory to `frontend/` and add `TMDB_KEY` as an environment variable.

No posters? Open `/api/health` on the site: it says whether the key is missing, rejected or working. Vercel applies a new key only after a redeploy.

## Layout

```
generate_data.py    builds frontend/data from the CSVs
data/               TMDB 5000 dataset
frontend/           the site (Next.js, TypeScript, Tailwind)
  app/lib/films.ts  search, filters and recommendations
  app/lib/tmdb.ts   posters, backdrops and trailers
```

`app.py`, `chk.py`, `backend/` and the notebook are earlier versions. The site doesn't use them.

This product uses the TMDB API but is not endorsed or certified by TMDB.
