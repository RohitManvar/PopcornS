"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bookmark, Compass, Search, Ticket } from "lucide-react";
import { useEffect, useRef } from "react";
import { filmHref } from "../lib/format";
import { useSaved } from "../lib/library";
import FilmSearch from "./FilmSearch";

const LINKS = [
  { href: "/", label: "For you", icon: Ticket },
  { href: "/browse", label: "Browse", icon: Compass },
  { href: "/my-list", label: "My list", icon: Bookmark },
];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const count = useSaved().filter((f) => !f.watched).length;
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);

  function openSearch() {
    dialog.current?.showModal();
    input.current?.focus();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = (e.target as HTMLElement).closest?.("input, textarea, select");
      const slash = e.key === "/" && !typing;
      const commandK = e.key === "k" && (e.metaKey || e.ctrlKey);
      if ((slash || commandK) && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        openSearch();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-ink">
      <div className="shell flex h-16 items-center gap-2 sm:gap-6">
        <Link href="/" className="flex items-center gap-1 font-display text-xl font-extrabold tracking-tight">
          <Image src="/logo.png" alt="" width={48} height={42} className="-ml-2" unoptimized preload />
          <span className="max-[26rem]:sr-only">PopcornS</span>
        </Link>
        <nav aria-label="Main" className="ml-auto flex sm:ml-0">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const current = href === pathname;
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-lg px-2.5 text-[0.9375rem] font-medium sm:px-3 ${
                  current ? "text-butter" : "text-dim hover:text-cream"
                }`}
              >
                <Icon size={18} aria-hidden className="hidden sm:block" />
                {label}
                {href === "/my-list" && count > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-butter px-1.5 text-xs font-bold text-ink">
                    {count}
                    <span className="sr-only"> to watch</span>
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={openSearch}
          aria-label="Search films"
          className="btn px-3 sm:ml-auto sm:min-w-56 sm:justify-start sm:text-dim"
        >
          <Search size={18} aria-hidden />
          <span className="hidden sm:inline">Search films</span>
          <kbd className="ml-auto hidden rounded bg-ink px-2 py-0.5 font-sans text-xs sm:inline">/</kbd>
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-label="Search films"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-visible bg-transparent text-cream"
      >
        <FilmSearch
          inline
          inputRef={input}
          label="Search films"
          placeholder="Search by title"
          onPick={(film) => {
            dialog.current?.close();
            router.push(filmHref(film));
          }}
        />
      </dialog>
    </header>
  );
}
