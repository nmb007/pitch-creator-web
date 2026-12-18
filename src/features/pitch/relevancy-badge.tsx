"use client";

export type StudyRelevancy = "high" | "medium" | "low";

export const RELEVANCY_ORDER: Record<StudyRelevancy, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export const RELEVANCY_LABEL: Record<StudyRelevancy, string> = {
  high: "Strong match",
  medium: "Partial match",
  low: "Weak match",
};

const RELEVANCY_FILLED: Record<StudyRelevancy, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export function parseRelevancy(value: unknown): StudyRelevancy | undefined {
  if (value === "high" || value === "medium" || value === "low") {
    return value;
  }
  return undefined;
}

function relevancyBadgeClass(relevancy: StudyRelevancy): string {
  switch (relevancy) {
    case "high":
      return "bg-[color-mix(in_srgb,var(--accent)_16%,white)] text-[var(--accent)]";
    case "medium":
      return "bg-amber-50 text-amber-800";
    case "low":
      return "bg-stone-100 text-stone-500";
  }
}

function relevancyBarClass(relevancy: StudyRelevancy, filled: boolean): string {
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

function RelevancyMeter({ relevancy }: { relevancy: StudyRelevancy }) {
  const filled = RELEVANCY_FILLED[relevancy];
  const heights = ["h-1.5", "h-2.5", "h-3.5"] as const;
  return (
    <span className="inline-flex items-end gap-0.5" aria-hidden="true">
      {heights.map((height, index) => (
        <span
          key={height}
          className={`w-1 rounded-[1px] ${height} ${relevancyBarClass(relevancy, index < filled)}`}
        />
      ))}
    </span>
  );
}

export function RelevancyBadge({ relevancy }: { relevancy: StudyRelevancy }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium tracking-wide ${relevancyBadgeClass(relevancy)}`}
      aria-label={RELEVANCY_LABEL[relevancy]}
    >
      <RelevancyMeter relevancy={relevancy} />
      {RELEVANCY_LABEL[relevancy]}
    </span>
  );
}
