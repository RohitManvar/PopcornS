"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import type { BrowseFilters } from "../lib/films";

interface Props {
  filters: BrowseFilters;
  genres: string[];
  decades: number[];
  languages: { code: string; label: string }[];
  sorts: [value: string, label: string][];
}

/** The URL holds the filters, so every view can be shared and the back button works. */
export default function Filters({ filters, genres, decades, languages, sorts }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const genreRow = useRef<HTMLDivElement>(null);

  // On phones the genres scroll sideways: bring the chosen one into view.
  useEffect(() => {
    const row = genreRow.current;
    const chosen = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && chosen) row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
  }, [filters.genre]);

  function set(patch: Partial<Record<keyof BrowseFilters, string>>) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, ...patch })) {
      if (value && value !== "popular") query.set(key, String(value));
    }
    startTransition(() => router.push(`/browse?${query}`, { scroll: false }));
  }

  const active = filters.genre || filters.decade || filters.language || filters.rating || filters.person;

  return (
    <div className={`mt-7 transition-opacity ${pending ? "opacity-60" : ""}`} aria-busy={pending}>
      <div
        ref={genreRow}
        role="group"
        aria-label="Genre"
        className="bleed-row relative flex gap-2 overflow-x-auto py-1 sm:flex-wrap"
      >
        {["", ...genres].map((g) => {
          const selected = (filters.genre ?? "") === g;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={selected}
              onClick={() => set({ genre: g })}
              className={`min-h-11 shrink-0 rounded-full px-4 text-[0.9375rem] font-medium sm:min-h-10 ${
                selected ? "bg-butter text-ink" : "bg-seat text-cream hover:bg-seat-high"
              }`}
            >
              {g || "All"}
            </button>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Select label="Decade" value={filters.decade} onChange={(decade) => set({ decade })}>
          <option value="">Any decade</option>
          {decades.map((d) => <option key={d} value={d}>{d}s</option>)}
        </Select>
        <Select label="Rating" value={filters.rating} onChange={(rating) => set({ rating })}>
          <option value="">Any rating</option>
          {[8, 7, 6, 5].map((r) => <option key={r} value={r}>{r} and up</option>)}
        </Select>
        <Select label="Language" value={filters.language} onChange={(language) => set({ language })}>
          <option value="">Any language</option>
          {languages.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </Select>
        <Select label="Sort" value={filters.sort} onChange={(sort) => set({ sort: sort as BrowseFilters["sort"] })}>
          {sorts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        {active && (
          <button
            type="button"
            onClick={() => set({ genre: "", decade: "", language: "", rating: "", person: "" })}
            className="btn max-sm:col-span-2"
          >
            <X size={16} aria-hidden /> Clear filters
          </button>
        )}
      </div>
    </div>
  );
}

function Select({
  label, value, onChange, children,
}: {
  label: string;
  value: string | number | undefined;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <select aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="field sm:w-auto">
      {children}
    </select>
  );
}
