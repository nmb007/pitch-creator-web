"use client";

const STUDY_SECTION_KEYS = [
  { key: "background", label: "Background" },
  { key: "challenge", label: "Challenge" },
  { key: "approach", label: "Approach" },
  { key: "solution", label: "Solution" },
  { key: "outcome", label: "Outcome" },
  { key: "tech_stack", label: "Tech stack" },
] as const;

export type StudySectionFields = {
  background?: string | null;
  challenge?: string | null;
  approach?: string | null;
  solution?: string | null;
  outcome?: string | null;
  tech_stack?: string | null;
  raw_text?: string | null;
};

function filledSections(
  study: StudySectionFields,
): { label: string; text: string }[] {
  const sections: { label: string; text: string }[] = [];
  for (const { key, label } of STUDY_SECTION_KEYS) {
    const value = study[key];
    if (typeof value !== "string") {
      continue;
    }
    const text = value.trim();
    if (!text) {
      continue;
    }
    sections.push({ label, text });
  }
  return sections;
}

export function StudySectionsBody({
  study,
  emptyLabel = "No details available for this study.",
}: {
  study: StudySectionFields;
  emptyLabel?: string;
}) {
  const sections = filledSections(study);
  if (sections.length > 0) {
    return (
      <div className="flex flex-col gap-5">
        {sections.map((section) => (
          <section key={section.label} className="min-w-0">
            <h4 className="border-l-[3px] border-[var(--accent)] pl-3 text-sm font-bold tracking-wide text-stone-900 uppercase">
              {section.label}
            </h4>
            <p className="mt-2 pl-[15px] text-[15px] leading-relaxed whitespace-pre-wrap text-stone-700">
              {section.text}
            </p>
          </section>
        ))}
      </div>
    );
  }
  if (study.raw_text?.trim()) {
    return (
      <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-stone-700">
        {study.raw_text.trim()}
      </p>
    );
  }
  return <p className="text-sm text-stone-500">{emptyLabel}</p>;
}
