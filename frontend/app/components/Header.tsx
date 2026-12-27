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
        <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2 font-display text-xl font-extrabold tracking-tight">
          <Image src="/logo.svg" alt="" width={36} height={36} unoptimized preload />
          PopcornS
        </Link>
        {/* A tab bar within thumb reach on phones, part of the header from there up. */}
        <nav
          aria-label="Main"
          className="flex max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:border-t max-sm:border-line max-sm:bg-ink max-sm:pb-[env(safe-area-inset-bottom)]"
        >
          {LINKS.map(({ href, label, icon: Icon }) => {
            const current = href === pathname;
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`relative flex items-center font-medium max-sm:h-14 max-sm:flex-1 max-sm:flex-col max-sm:justify-center max-sm:gap-0.5 max-sm:text-xs sm:min-h-11 sm:gap-2 sm:rounded-lg sm:px-3 sm:text-[0.9375rem] ${
                  current ? "text-butter" : "text-dim hover:text-cream"
                }`}
              >
                <Icon aria-hidden className="size-5 sm:size-[1.125rem]" />
                {label}
                {href === "/my-list" && count > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-butter px-1.5 text-xs font-bold text-ink max-sm:absolute max-sm:left-[calc(50%+0.5rem)] max-sm:top-1">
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
          className="btn ml-auto w-11 px-0 lg:w-56 lg:justify-start lg:px-3 lg:text-dim"
        >
          <Search size={18} aria-hidden />
          <span className="hidden lg:inline">Search films</span>
          <kbd className="ml-auto hidden rounded bg-ink px-2 py-0.5 font-sans text-xs lg:inline">/</kbd>
        </button>
      </div>

      <dialog
        ref={dialog}
        aria-label="Search films"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="mx-auto mt-3 sm:mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-visible bg-transparent text-cream"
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
