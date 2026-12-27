import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";
import Providers from "./providers";

const heading = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-heading" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const description =
  "Pick a few films you love and get matches that say why they fit. 4,800 films, trailers and a watchlist, with no sign-up.";

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "PopcornS: find your next favourite film", template: "%s | PopcornS" },
  description,
  openGraph: { siteName: "PopcornS", type: "website", images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#16121a", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} antialiased`}>
      <body className="flex flex-col font-sans">
        <a
          href="#main"
          className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50"
        >
          Skip to content
        </a>
        <Providers>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
        </Providers>
        <footer className="shell mt-24 border-t border-line py-8 text-sm text-dim">
          <p className="max-w-prose">
            Film data and images come from TMDB. This product uses the TMDB API but is not endorsed or
            certified by TMDB. The catalogue covers 4,800 films released up to 2017.
          </p>
        </footer>
      </body>
    </html>
  );
}
