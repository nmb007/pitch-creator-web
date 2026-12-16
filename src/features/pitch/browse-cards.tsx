"use client";

import { Bubble, BubbleContent } from "@/components/ui/bubble";

export type BrowseRelevancy = "high" | "medium" | "low";

export type BrowseStudyCard = {
  rank: number;
  category: string;
  title: string;
  why_matched: string;
  relevancy?: BrowseRelevancy;
};

const RELEVANCY_ORDER: Record<BrowseRelevancy, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const RELEVANCY_LABEL: Record<BrowseRelevancy, string> = {
  high: "Strong match",
  medium: "Partial match",
  low: "Weak match",
};

function parseRelevancy(value: unknown): BrowseRelevancy | undefined {
  if (value === "high" || value === "medium" || value === "low") {
    return value;
  }
  return undefined;
}

function parseBrowseOutput(output: unknown): BrowseStudyCard[] {
  if (!output || typeof output !== "object") {
    return [];
  }
  const record = output as { studies?: unknown };
  if (!Array.isArray(record.studies)) {
    return [];
  }
  const cards: BrowseStudyCard[] = [];
  for (const item of record.studies) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const row = item as Record<string, unknown>;
    const rank = typeof row.rank === "number" ? row.rank : cards.length + 1;
    const category = typeof row.category === "string" ? row.category : "";
    const title = typeof row.title === "string" ? row.title : "Study";
    const why_matched =
      typeof row.why_matched === "string" ? row.why_matched : "";
    const relevancy = parseRelevancy(row.relevancy);
    if (!title && !why_matched) {
      continue;
    }
    cards.push({ rank, category, title, why_matched, relevancy });
  }
  return cards.sort((a, b) => {
    const aOrder = a.relevancy != null ? RELEVANCY_ORDER[a.relevancy] : 99;
    const bOrder = b.relevancy != null ? RELEVANCY_ORDER[b.relevancy] : 99;
    if (aOrder !== bOrder) {
      return aOrder - bOrder;
    }
    return a.rank - b.rank;
  });
}

const RELEVANCY_FILLED: Record<BrowseRelevancy, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function relevancyBadgeClass(relevancy: BrowseRelevancy): string {
  switch (relevancy) {
    case "high":
      return "bg-[color-mix(in_srgb,var(--accent)_16%,white)] text-[var(--accent)]";
    case "medium":
      return "bg-amber-50 text-amber-800";
    case "low":
      return "bg-stone-100 text-stone-500";
  }
}

function relevancyBarClass(relevancy: BrowseRelevancy, filled: boolean): string {
  if (!filled) {
    return "bg-current/20";
  }
  switch (relevancy) {
    case "high":
      return "bg-[var(--accent)]";
    case "medium":
      return "bg-amber-600";
    case "low":
      return "bg-stone-400";
  }
}

function RelevancyMeter({ relevancy }: { relevancy: BrowseRelevancy }) {
  const filled = RELEVANCY_FILLED[relevancy];
  const heights = ["h-1.5", "h-2.5", "h-3.5"] as const;
  return (
    <span
      className="inline-flex items-end gap-0.5"
      aria-hidden="true"
    >
      {heights.map((height, index) => (
        <span
          key={height}
          className={`w-1 rounded-[1px] ${height} ${relevancyBarClass(relevancy, index < filled)}`}
        />
      ))}
    </span>
  );
}

export function BrowseCards({ output }: { output: unknown }) {
  const studies = parseBrowseOutput(output);
  if (studies.length === 0) {
    return (
      <Bubble variant="secondary">
        <BubbleContent>
          No studies matched that search. Try a broader brief or different
          keywords.
        </BubbleContent>
      </Bubble>
    );
  }
  const intro =
    studies.length === 1
      ? "Please find the matching case study below."
      : `Please find the ${studies.length} matching case studies below.`;

  return (
    <div className="mt-2 flex flex-col gap-2">
      <p className="text-sm leading-relaxed text-foreground/90">{intro}</p>
      <ul className="flex flex-col gap-2">
      {studies.map((study) => {
        const relevancy = study.relevancy;
        return (
          <li
            key={`${study.rank}-${study.title}`}
            className="rounded-xl border border-border bg-card p-4"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {relevancy != null ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium tracking-wide ${relevancyBadgeClass(relevancy)}`}
                    aria-label={RELEVANCY_LABEL[relevancy]}
                  >
                    <RelevancyMeter relevancy={relevancy} />
                    {RELEVANCY_LABEL[relevancy]}
                  </span>
                ) : null}
                {study.category ? (
                  <p className="text-xs text-muted-foreground">{study.category}</p>
                ) : null}
              </div>
              <h3
                className={
                  relevancy != null || study.category
                    ? "mt-1.5 text-base font-semibold leading-snug text-foreground"
                    : "text-base font-semibold leading-snug text-foreground"
                }
              >
                {study.title}
              </h3>
              {study.why_matched ? (
                <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                  {study.why_matched}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
      </ul>
    </div>
  );
}
