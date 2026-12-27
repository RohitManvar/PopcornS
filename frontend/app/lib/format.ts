export const MAX_PICKS = 5;

export function filmHref(film: { id: number; title: string }) {
  const slug = film.title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `/movie/${film.id}${slug ? `-${slug}` : ""}`;
}

export function posterUrl(path: string, width: 92 | 185 | 342 | 500 = 342) {
  return `https://image.tmdb.org/t/p/w${width}${path}`;
}

export function backdropUrl(path: string) {
  return `https://image.tmdb.org/t/p/w1280${path}`;
}

export function runtimeLabel(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(" ");
}

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

export function languageLabel(code: string) {
  if (code === "cn") return "Cantonese"; // TMDB's own code, not ISO
  if (code === "xx") return "No dialogue";
  try {
    return languageNames.of(code) ?? code;
  } catch {
    return code;
  }
}
