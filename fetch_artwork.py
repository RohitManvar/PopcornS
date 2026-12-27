"""
Saves TMDB poster, backdrop and trailer links for every film to
frontend/data/artwork.json, so the live site needs no API key.

    TMDB_KEY=... python fetch_artwork.py

Run it after generate_data.py, and every few months: links go out of date.
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

DATA = Path(__file__).resolve().parent / "frontend" / "data"
KEY = os.environ.get("TMDB_KEY", "").strip()


def get(film_id):
    url = f"https://api.themoviedb.org/3/movie/{film_id}?append_to_response=videos"
    headers = {"Accept": "application/json"}
    if KEY.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {KEY}"
    else:
        url += f"&api_key={KEY}"
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=15) as res:
                return json.load(res)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return {}  # removed from TMDB
            if e.code == 401:
                raise SystemExit("TMDB rejected the key")
            time.sleep(int(e.headers.get("Retry-After") or 2**attempt))
        except (urllib.error.URLError, TimeoutError):
            time.sleep(2**attempt)
    raise SystemExit(f"Gave up on film {film_id}; nothing was saved")


def trailer(videos):
    found = [v for v in videos if v["site"] == "YouTube" and v["type"] == "Trailer"]
    found.sort(key=lambda v: (not v["official"], v["iso_639_1"] != "en"))
    return found[0]["key"] if found else None


def artwork(film_id):
    d = get(film_id)
    return film_id, [d.get("poster_path"), d.get("backdrop_path"), trailer(d.get("videos", {}).get("results", []))]


def main():
    if not KEY:
        sys.exit("Set TMDB_KEY first")
    ids = [film["id"] for film in json.loads((DATA / "movies.json").read_text(encoding="utf-8"))]
    get(ids[0])  # fail early on a bad key
    with ThreadPoolExecutor(12) as pool:
        result = dict(pool.map(artwork, ids))
    (DATA / "artwork.json").write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
    for i, name in enumerate(("posters", "backdrops", "trailers")):
        print(f"{name}: {sum(bool(a[i]) for a in result.values())} of {len(ids)}")


if __name__ == "__main__":
    main()
