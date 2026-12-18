"use client";

import type { AssembledToolCall } from "@langchain/react";

import { BrowseCards } from "@/features/pitch/browse-cards";
import type { MatchItem } from "@/features/pitch/chat-types";
import { StudyMatchCards } from "@/features/pitch/study-match-card";
import { ToolShell } from "@/features/pitch/ui/tool";
import { CodeBlock, CodeBlockContent } from "@/components/ui/code-block";

function prettyJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function toolSubtitle(input: unknown): string | undefined {
  if (!input || typeof input !== "object") {
    return undefined;
  }
  const record = input as Record<string, unknown>;
  const query = record.search_query ?? record.query ?? record.brief;
  return typeof query === "string" && query.trim() ? query.trim() : undefined;
}

function parseToolOutput(output: unknown): Record<string, unknown> | null {
  if (output == null) {
    return null;
  }
  if (typeof output === "string") {
    try {
      const parsed: unknown = JSON.parse(output);
      return parsed && typeof parsed === "object"
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  if (typeof output === "object") {
    return output as Record<string, unknown>;
  }
  return null;
}

function toolOutputError(output: unknown): string | null {
  const record = parseToolOutput(output);
  if (!record || record.ok !== false) {
    return null;
  }
  return typeof record.error === "string" && record.error.trim()
    ? record.error.trim()
    : null;
}

function studyCount(output: unknown): number | undefined {
  const record = parseToolOutput(output);
  if (!record) {
    return undefined;
  }
  const studies = record.studies;
  return Array.isArray(studies) ? studies.length : undefined;
}

function GenericToolCard({ call }: { call: AssembledToolCall }) {
  const genericSubtitle = toolSubtitle(call.input);
  return (
    <ToolShell
      title={call.name}
      {...(genericSubtitle ? { subtitle: genericSubtitle } : {})}
      defaultOpen={false}
    >
      <CodeBlock size="sm">
        <CodeBlockContent wrap className="max-h-64">
          {prettyJson({ input: call.input, output: call.output })}
        </CodeBlockContent>
      </CodeBlock>
    </ToolShell>
  );
}

export function ToolCard({
  call,
  matches,
  matchesLoading = false,
  selectedStudyIds,
  hasPage,
  onToggleStudy,
  busy,
  onGenerate,
  onOpenStudy,
}: {
  call: AssembledToolCall;
  matches: MatchItem[];
  matchesLoading?: boolean;
  selectedStudyIds: string[];
  hasPage: boolean;
  onToggleStudy: (studyId: string, next: boolean) => void;
  busy?: boolean;
  onGenerate?: () => void;
  onOpenStudy?: (studyId: string) => void;
}) {
  const status = call.status;
  const subtitle = toolSubtitle(call.input);

  if (status === "running" || status === "error" || status === "incomplete") {
    const title =
      status === "error"
        ? `Tool · ${call.name}`
        : status === "incomplete"
          ? `Waiting · ${call.name}`
          : call.name;
    const shellSubtitle = status === "error" ? call.error : subtitle;
    return (
      <ToolShell
        title={title}
        {...(shellSubtitle ? { subtitle: shellSubtitle } : {})}
        running={status === "running"}
      />
    );
  }

  if (call.name === "browse_studies") {
    const outputError = toolOutputError(call.output);
    return (
      <div className="flex flex-col gap-2">
        <ToolShell
          title="browse_studies"
          {...(subtitle ? { subtitle } : {})}
          {...(outputError ? { error: outputError } : {})}
        />
        <BrowseCards
          output={call.output}
          {...(onOpenStudy ? { onOpenStudy } : {})}
        />
      </div>
    );
  }

  if (call.name === "recommend_pitch_studies") {
    const outputError = toolOutputError(call.output);
    const count = studyCount(call.output) ?? matches.length;
    const empty = !matchesLoading && count === 0 && matches.length === 0;
    const countLabel = matchesLoading
      ? "Loading studies…"
      : empty
        ? "No studies suggested"
        : count === 1
          ? "1 study suggested"
          : `${count} studies suggested`;
    return (
      <div className="flex flex-col gap-2">
        <ToolShell
          title="recommend_pitch_studies"
          subtitle={subtitle ?? countLabel}
          {...(outputError ? { error: outputError } : {})}
        />
        <StudyMatchCards
          matches={matches}
          loading={matchesLoading}
          selectedStudyIds={selectedStudyIds}
          hasPage={hasPage}
          onToggle={onToggleStudy}
          {...(busy !== undefined ? { busy } : {})}
          {...(onGenerate ? { onGenerate } : {})}
          {...(onOpenStudy ? { onOpenStudy } : {})}
        />
      </div>
    );
  }

  return <GenericToolCard call={call} />;
}

export function toolCallsForMessage(
  messageToolCallIds: Array<string | undefined>,
  all: AssembledToolCall[],
): AssembledToolCall[] {
  const ids = new Set(messageToolCallIds.filter(Boolean) as string[]);
  if (ids.size === 0) {
    return [];
  }
  return all.filter((call) => ids.has(call.callId));
}