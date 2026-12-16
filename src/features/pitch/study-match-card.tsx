"use client";

import { BookOpen, ChevronRight } from "lucide-react";
import { useState } from "react";

import type { MatchItem } from "@/features/pitch/chat-types";

export function StudyMatchCard({
  match,
  selectable,
  checked,
  onToggle,
}: {
  match: MatchItem;
  selectable: boolean;
  checked: boolean;
  onToggle: (studyId: string, next: boolean) => void;
}) {
  const [sourceOpen, setSourceOpen] = useState(false);
  return (
    <li
      className={
        selectable && checked
          ? "rounded-xl border border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_10%,white)] p-4"
          : "rounded-xl border border-stone-300 bg-white p-4"
      }
    >
      <div className="flex items-start gap-3">
        {selectable ? (
          <label className="mt-0.5 flex size-6 shrink-0 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              className="size-4 accent-[var(--accent)]"
              checked={checked}
              onChange={(event) => onToggle(match.study_id, event.target.checked)}
              aria-label={`Select ${match.title}`}
            />
          </label>
        ) : (
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-stone-200/80 text-xs font-medium text-stone-600">
            {match.rank}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs text-stone-500">{match.section}</p>
          <h3 className="mt-0.5 text-base font-semibold leading-snug text-stone-800">
            {match.title}
          </h3>
        </div>
      </div>
      {match.reason ? (
        <div className="mt-3">
          <p className="text-[11px] font-medium tracking-wide text-stone-500 uppercase">
            Why it fits
          </p>
          <p className="mt-1 text-sm leading-relaxed text-stone-800">{match.reason}</p>
        </div>
      ) : null}
      {match.source_quote ? (
        <div className="mt-3 overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
          <button
            type="button"
            className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-stone-600 transition-colors hover:bg-stone-100"
            aria-expanded={sourceOpen}
            onClick={() => setSourceOpen((open) => !open)}
          >
            <BookOpen className="size-3.5 shrink-0 text-stone-500" strokeWidth={1.75} />
            <span className="min-w-0 flex-1 text-[13px] font-medium">Source</span>
            <ChevronRight
              className={`size-4 shrink-0 text-stone-400 transition-transform ${
                sourceOpen ? "rotate-90" : ""
              }`}
              strokeWidth={1.75}
            />
          </button>
          {sourceOpen ? (
            <div className="border-t border-stone-200 px-3 py-3">
              <blockquote className="border-l-2 border-stone-300 pl-3 text-sm leading-relaxed whitespace-pre-wrap text-stone-600">
                {match.source_quote}
              </blockquote>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}