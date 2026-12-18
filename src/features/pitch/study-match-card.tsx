"use client";

import { BookOpen, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import type { MatchItem } from "@/features/pitch/chat-types";
import {
  parseRelevancy,
  RelevancyBadge,
  RELEVANCY_ORDER,
} from "@/features/pitch/relevancy-badge";
import { Bubble, BubbleContent } from "@/components/ui/bubble";

function StudyMatchCard({
  match,
  selectable,
  checked,
  onToggle,
  onOpenStudy,
}: {
  match: MatchItem;
  selectable: boolean;
  checked: boolean;
  onToggle: (studyId: string, next: boolean) => void;
  onOpenStudy?: (studyId: string) => void;
}) {
  const [sourceOpen, setSourceOpen] = useState(false);
  const relevancy = parseRelevancy(match.relevancy);
  const titleClass =
    relevancy != null || match.section
      ? "mt-1.5 text-base font-semibold leading-snug text-stone-800"
      : "text-base font-semibold leading-snug text-stone-800";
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
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {relevancy != null ? <RelevancyBadge relevancy={relevancy} /> : null}
            {match.section ? (
              <p className="text-xs text-stone-500">{match.section}</p>
            ) : null}
          </div>
          {onOpenStudy ? (
            <button
              type="button"
              className={`${titleClass} cursor-pointer text-left transition-colors hover:text-[var(--accent)]`}
              onClick={() => onOpenStudy(match.study_id)}
            >
              {match.title}
            </button>
          ) : (
            <h3 className={titleClass}>{match.title}</h3>
          )}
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

export function StudyMatchCards({
  matches,
  loading = false,
  selectedStudyIds,
  hasPage,
  onToggle,
  busy,
  onGenerate,
  onOpenStudy,
  emptyMessage = "No studies were recommended for this brief. Refine the requirements and try again.",
}: {
  matches: MatchItem[];
  loading?: boolean;
  selectedStudyIds: string[];
  hasPage: boolean;
  onToggle: (studyId: string, next: boolean) => void;
  busy?: boolean;
  onGenerate?: () => void;
  onOpenStudy?: (studyId: string) => void;
  emptyMessage?: string;
}) {
  const ordered = useMemo(
    () =>
      [...matches].sort((a, b) => {
        const aRel = parseRelevancy(a.relevancy);
        const bRel = parseRelevancy(b.relevancy);
        const aOrder = aRel != null ? RELEVANCY_ORDER[aRel] : 99;
        const bOrder = bRel != null ? RELEVANCY_ORDER[bRel] : 99;
        if (aOrder !== bOrder) {
          return aOrder - bOrder;
        }
        return a.rank - b.rank;
      }),
    [matches],
  );

  if (loading && matches.length === 0) {
    return (
      <Bubble variant="secondary">
        <BubbleContent>Loading recommended studies…</BubbleContent>
      </Bubble>
    );
  }
  if (matches.length === 0) {
    return (
      <Bubble variant="secondary">
        <BubbleContent>{emptyMessage}</BubbleContent>
      </Bubble>
    );
  }

  const intro =
    ordered.length === 1
      ? "Please find the matching case study below."
      : `Please find the ${ordered.length} matching case studies below.`;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm leading-relaxed text-foreground/90">{intro}</p>
      <ul className="flex flex-col gap-3">
        {ordered.map((match) => (
          <StudyMatchCard
            key={`${match.study_id}-${match.rank}`}
            match={match}
            selectable={!hasPage}
            checked={selectedStudyIds.includes(match.study_id)}
            onToggle={onToggle}
            {...(onOpenStudy ? { onOpenStudy } : {})}
          />
        ))}
      </ul>
      {!hasPage && onGenerate ? (
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            className="cursor-pointer rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
            disabled={busy || selectedStudyIds.length === 0}
            onClick={onGenerate}
          >
            {busy ? "Generating…" : "Generate pitch"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
