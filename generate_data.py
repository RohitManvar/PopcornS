"""
Builds the two JSON files the web app reads, straight from the TMDB CSVs.

    pip install pandas scikit-learn
    python generate_data.py            # write frontend/data/*.json
    python generate_data.py --eval     # also print quality metrics

Each film is described by several separate signals (story keywords, plot text,
genres, director, cast, title). Every signal gets its own cosine similarity and
the weighted sum is the match score, nudged by how well-rated and well-known
the candidate is.
"""

import ast
import json
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "frontend" / "data"
TOP_K = 40

WEIGHTS = {
    "keywords": 0.30,
    "overview": 0.24,
    "genres": 0.24,
    "director": 0.07,
    "cast": 0.07,
    "title": 0.08,
}
QUALITY_WEIGHT = 0.08
MIN_VOTES = 50  # films below this are never recommended (they stay searchable)


def names(raw, limit=None):
    return [item["name"] for item in ast.literal_eval(raw)[:limit]]


def director(raw):
    return next((p["name"] for p in ast.literal_eval(raw) if p["job"] == "Director"), "")


def load():
    movies = pd.read_csv(ROOT / "data" / "tmdb_5000_movies.csv")
    credits = pd.read_csv(ROOT / "data" / "tmdb_5000_credits.csv")
    # Join on id: titles are not unique (there are two films called "Batman").
    df = movies.merge(credits.drop(columns="title"), left_on="id", right_on="movie_id")
    df["overview"] = df["overview"].fillna("")
    df = df[df["overview"].str.strip() != ""].reset_index(drop=True)
    df["year"] = pd.to_datetime(df["release_date"], errors="coerce").dt.year.fillna(0).astype(int)
    df["genres"] = df["genres"].map(names)
    df["keywords"] = df["keywords"].map(names)
    df["cast"] = df["cast"].map(lambda c: names(c, 5))
    df["director"] = df["crew"].map(director)
    return df


def quality(df):
    """0-1: IMDb-style weighted rating blended with how widely seen a film is."""
    votes, rating = df["vote_count"], df["vote_average"]
    prior = 300
    weighted = (votes * rating + prior * rating[votes >= MIN_VOTES].mean()) / (votes + prior)
    span = weighted.max() - weighted.min()
    known = np.log1p(votes) / np.log1p(votes.max())
    return (0.6 * (weighted - weighted.min()) / span + 0.4 * known).to_numpy()


def similarity(df, weights=WEIGHTS):
    whole = dict(analyzer=lambda items: items)  # treat "Tom Hanks" as one token
    text = dict(stop_words="english", sublinear_tf=True)
    title = df["title"].str.replace(r"\b(part|episode|chapter|vol|volume|[ivx]+)\b", " ", case=False, regex=True)
    signals = {
        "keywords": (TfidfVectorizer(**whole), df["keywords"]),
        "overview": (TfidfVectorizer(min_df=2, **text), df["overview"]),
        "genres": (TfidfVectorizer(**whole), df["genres"]),
        "director": (TfidfVectorizer(**whole), df["director"].map(lambda d: [d] if d else [])),
        "cast": (TfidfVectorizer(**whole), df["cast"]),
        "title": (TfidfVectorizer(**text), title),
    }
    total = np.zeros((len(df), len(df)), dtype=np.float32)
    for name, (vectorizer, column) in signals.items():
        if weights.get(name):
            matrix = vectorizer.fit_transform(column).astype(np.float32)
            total += weights[name] * (matrix @ matrix.T).toarray()
    return total


def rank(df, weights=WEIGHTS):
    score = similarity(df, weights)
    score += QUALITY_WEIGHT * quality(df).astype(np.float32)
    score[:, (df["vote_count"] < MIN_VOTES).to_numpy()] = -1
    np.fill_diagonal(score, -1)
    order = np.argsort(-score, axis=1, kind="stable")[:, :TOP_K]
    return order, score


def franchise(title):
    """'Toy Story 3' -> 'toy story', 'Iron Man 2' -> 'iron man'."""
    stem = re.split(r":| - ", title.lower())[0]
    stem = re.sub(r"\b(part|episode|chapter)?\s*(\d+|[ivx]+)$", "", stem).strip()
    return stem if len(stem) > 3 else ""


def report(name, order, df):
    votes = df["vote_count"].to_numpy()
    stems = df["title"].map(franchise)
    groups = {s: set(g.index) for s, g in df[votes >= MIN_VOTES].groupby(stems) if s and len(g) > 1}
    recall = [
        len(set(order[i][:10]) & (g - {i})) / min(10, len(g) - 1) for g in groups.values() for i in g
    ]
    top10 = np.concatenate([np.asarray(row[:10], dtype=int) for row in order])
    print(f"{name:24} sequels found {np.mean(recall):5.1%} | obscure picks {np.mean(votes[top10] < MIN_VOTES):5.1%}"
          f" | avg rating {df['vote_average'].to_numpy()[top10].mean():.2f}"
          f" | most-repeated film {np.bincount(top10).max():4d}x | distinct films {len(set(top10))}")


def evaluate(df, order):
    """Compare with the original model: one bag of words, plain cosine."""
    tags = [
        " ".join(o.split() + [w.replace(" ", "") for w in g + k + c[:3] + [d]]).lower()
        for o, g, k, c, d in zip(df["overview"], df["genres"], df["keywords"], df["cast"], df["director"])
    ]
    m = TfidfVectorizer(max_features=5000, stop_words="english", use_idf=False).fit_transform(tags)
    base = (m @ m.T).toarray()
    np.fill_diagonal(base, -1)
    report("original", np.argsort(-base, axis=1)[:, :10], df)
    report("new (title ignored)", rank(df, {**WEIGHTS, "title": 0})[0], df)
    report("new", order, df)
    for title in ("Inception", "Titanic", "Toy Story", "The Godfather", "Avatar", "The Notebook", "Get Out"):
        hits = df.index[df["title"] == title]
        if len(hits):
            print(f"  {title}: " + ", ".join(df["title"][order[hits[0]][:7]]))


def main():
    df = load()
    order, score = rank(df)

    movies = [
        {
            "id": int(r.id), "title": r.title, "overview": r.overview,
            "rating": round(float(r.vote_average), 1), "votes": int(r.vote_count),
            "popularity": round(float(r.popularity), 2), "year": int(r.year),
            "runtime": int(r.runtime) if pd.notna(r.runtime) and r.runtime else None,
            "language": r.original_language, "genres": r.genres,
            "director": r.director, "cast": r.cast, "keywords": r.keywords[:15],
        }
        for r in df.itertuples()
    ]
    ids = df["id"].tolist()
    similar = {
        ids[i]: [[ids[j], round(float(score[i, j]), 3)] for j in row] for i, row in enumerate(order)
    }

    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in (("movies.json", movies), ("similar.json", similar)):
        path = OUT / name
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{path.relative_to(ROOT)}: {path.stat().st_size / 1e6:.1f} MB")

    if "--eval" in sys.argv:
        evaluate(df, order)


if __name__ == "__main__":
    main()
