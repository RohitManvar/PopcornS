import FilmCard from "./components/FilmCard";
import ForYou from "./components/ForYou";
import Link from "next/link";
import { browseFilms, starterFilms } from "./lib/films";
import { toCards } from "./lib/tmdb";

export const revalidate = 86400;

export default async function Home() {
  const [starters, topRated] = await Promise.all([
    toCards(starterFilms(18)),
    toCards(browseFilms({ sort: "rating" }).slice(0, 12)),
  ]);

  return (
    <>
      <ForYou starters={starters} />
      <section className="shell mt-16" aria-labelledby="top-rated">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="top-rated" className="text-2xl font-bold">Highest rated</h2>
          <Link href="/browse?sort=rating" className="py-2 font-medium text-butter hover:underline">
            See all
          </Link>
        </div>
        <div className="film-grid mt-5">
          {topRated.map((film) => <FilmCard key={film.id} film={film} />)}
        </div>
      </section>
    </>
  );
}
