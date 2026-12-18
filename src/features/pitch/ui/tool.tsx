"use client";

import { Wrench } from "lucide-react";
import { type ReactNode } from "react";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";

export function ToolShell({
  title,
  subtitle,
  error,
  running = false,
  children,
  defaultOpen = false,
}: {
  title: string;
  subtitle?: string;
  error?: string;
  running?: boolean;
  children?: ReactNode;
  defaultOpen?: boolean;
}) {
  const status = error ? ("error" as const) : running ? ("running" as const) : null;
  const line = (
    <TraceLine {...(status ? { status } : {})}>
      <TraceIcon>
        <Wrench />
      </TraceIcon>
      <TraceTitle>{title}</TraceTitle>
      {error ? (
        <TraceDescription className="text-destructive">{error}</TraceDescription>
      ) : subtitle ? (
        <TraceDescription>{subtitle}</TraceDescription>
      ) : null}
    </TraceLine>
  );

  if (children == null) {
    return <Trace>{line}</Trace>;
  }

  return (
    <Trace>
      <TraceCollapsible defaultOpen={defaultOpen}>
        <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
        <TraceCollapsibleContent>{children}</TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
