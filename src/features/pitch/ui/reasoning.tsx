"use client";

import { CircleCheckIcon } from "lucide-react";
import { useState } from "react";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import { MarkdownBody } from "@/shared/ui/markdown-body";

function ReasoningLine({
  text,
  running,
}: {
  text: string;
  running: boolean;
}) {
  const [open, setOpen] = useState<boolean | undefined>();

  // Running state uses TraceTitle shimmer (status="running"); no spinner.
  const line = (
    <TraceLine {...(running ? { status: "running" as const } : {})}>
      {running ? null : (
        <TraceIcon>
          <CircleCheckIcon />
        </TraceIcon>
      )}
      <TraceTitle>{running ? "Thinking" : "Thought"}</TraceTitle>
    </TraceLine>
  );

  if (!text.trim()) {
    return line;
  }

  return (
    <TraceCollapsible
      open={open ?? running}
      onOpenChange={setOpen}
    >
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="whitespace-pre-wrap text-foreground">
        <MarkdownBody content={text} />
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

export function Reasoning({
  segments,
  running = false,
}: {
  segments: string[];
  running?: boolean;
}) {
  if (segments.length === 0) {
    return null;
  }
  return (
    <Trace>
      {segments.map((text, index) => (
        <ReasoningLine
          key={`reasoning-${index}`}
          text={text}
          running={running && index === segments.length - 1}
        />
      ))}
    </Trace>
  );
}

/** Pending turn indicator before the first streamed chunk or tool card. */
export function ThinkingIndicator() {
  return (
    <Trace aria-live="polite">
      <ReasoningLine text="" running />
    </Trace>
  );
}
