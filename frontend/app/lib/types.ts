export interface Film {
  id: number;
  title: string;
  overview: string;
  rating: number;
  votes: number;
  popularity: number;
  year: number;
  runtime: number | null;
  language: string;
  genres: string[];
  director: string;
  cast: string[];
  keywords: string[];
}

/** The slice of a film that a poster card needs. `poster` is a TMDB image path. */
export interface FilmCard {
  id: number;
  title: string;
  year: number;
  rating: number;
  genres: string[];
  poster: string | null;
}

export interface Recommendation extends FilmCard {
  /** Which of the picked films this one matched, and why. */
  because: string;
  reason: string;
}
