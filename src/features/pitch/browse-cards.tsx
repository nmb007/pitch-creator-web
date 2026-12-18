"use client";

import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  parseRelevancy,
  RelevancyBadge,
  RELEVANCY_ORDER,
  type StudyRelevancy,
} from "@/features/pitch/relevancy-badge";

export type BrowseStudyCard = {
  rank: number;
  category: string;
  title: string;
  why_matched: string;
  relevancy?: StudyRelevancy;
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
                  {relevancy != null ? <RelevancyBadge relevancy={relevancy} /> : null}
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
