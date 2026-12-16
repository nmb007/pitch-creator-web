"use client";

import { Bubble, BubbleContent } from "@/components/ui/bubble";

export type BrowseStudyCard = {
  rank: number;
  category: string;
  title: string;
  why_matched: string;
};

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
    if (!title && !why_matched) {
      continue;
    }
    cards.push({ rank, category, title, why_matched });
  }
  return cards;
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
  return (
    <ul className="mt-2 flex flex-col gap-2">
      {studies.map((study) => (
        <li
          key={`${study.rank}-${study.title}`}
          className="rounded-xl border border-border bg-card p-4"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
              {study.rank}
            </span>
            <div className="min-w-0 flex-1">
              {study.category ? (
                <p className="text-xs text-muted-foreground">{study.category}</p>
              ) : null}
              <h3 className="mt-0.5 text-base font-semibold leading-snug text-foreground">
                {study.title}
              </h3>
              {study.why_matched ? (
                <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                  {study.why_matched}
                </p>
              ) : null}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
