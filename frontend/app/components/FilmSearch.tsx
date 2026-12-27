"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useDeferredValue, useEffect, useId, useState } from "react";
import type { FilmCard } from "../lib/types";
import Poster from "./Poster";

interface Props {
  label: string;
  placeholder: string;
  onPick: (film: FilmCard) => void;
  /** Results push content down (in a dialog) instead of floating over it. */
  inline?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
}

function useDebounced(value: string, ms: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

export default function FilmSearch({ label, placeholder, onPick, inline, inputRef }: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const query = useDebounced(useDeferredValue(text.trim()), 150);

  const { data, isError } = useQuery({
    queryKey: ["search", query],
    queryFn: async ({ signal }): Promise<FilmCard[]> => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal });
      if (!res.ok) throw new Error("Search failed");
      return (await res.json()).films;
    },
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  });

  const films = data ?? [];
  const showing = open && text.trim().length > 0 && (data !== undefined || isError);

  function pick(film: FilmCard) {
    onPick(film);
    setText("");
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!films.length) return;
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + (e.key === "ArrowDown" ? 1 : films.length - 1)) % films.length);
    } else if (e.key === "Enter" && showing && films[active]) {
      e.preventDefault();
      pick(films[active]);
    } else if (e.key === "Escape" && showing) {
      e.preventDefault(); // first Escape closes the results, not the dialog around them
      setOpen(false);
    }
  }

  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Search size={20} aria-hidden className="pointer-events-none absolute left-4 top-4 text-dim" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={showing}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={showing && films[active] ? `${id}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="h-13 w-full rounded-xl bg-cream pl-12 pr-4 text-base text-ink placeholder:text-ink/60"
      />
      {showing && (
        <div
          className={`mt-2 overflow-hidden rounded-xl bg-seat ${
            inline ? "" : "absolute inset-x-0 z-30 shadow-2xl shadow-black/60"
          }`}
        >
          {films.length > 0 ? (
            <ul id={`${id}-list`} role="listbox" aria-label="Films" className="max-h-[60vh] overflow-y-auto p-1.5">
              {films.map((film, i) => (
                <li
                  key={film.id}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => setActive(i)}
                  onClick={() => pick(film)}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 ${i === active ? "bg-seat-high" : ""}`}
                >
                  <span className="relative h-14 w-[2.35rem] shrink-0 overflow-hidden rounded">
                    <Poster film={film} width={92} small />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{film.title}</span>
                    <span className="block truncate text-sm text-dim">
                      {[film.year || null, film.genres.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-4 text-dim">
              {isError
                ? "Search isn't responding. Try again in a moment."
                : `No film called “${query}”. The catalogue stops at 2017, so newer films aren't here.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
