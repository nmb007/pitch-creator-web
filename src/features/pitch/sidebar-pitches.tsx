"use client";

import { useQuery } from "@tanstack/react-query";
import { FileText, MessageSquare } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

import { apiClient } from "@/shared/api/client";

function PitchReadyIcon() {
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null);

  return (
    <span
      className="relative flex shrink-0 items-center"
      onMouseEnter={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        setTip({ top: rect.top - 6, left: rect.left + rect.width / 2 });
      }}
      onMouseLeave={() => setTip(null)}
    >
      {tip ? (
        <span
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-md bg-stone-800 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-white"
          style={{ top: tip.top, left: tip.left }}
        >
          Pitch ready
        </span>
      ) : null}
      <FileText
        className="size-3.5 text-[var(--accent)]"
        strokeWidth={1.75}
        aria-label="Pitch ready"
      />
    </span>
  );
}

export function SidebarPitches() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Only highlight on the chat route. /pitch/view shares ?id= but is a different page.
  const activeId = pathname === "/chat" ? searchParams.get("id") : null;

  const pitches = useQuery({
    queryKey: ["pitches"],
    queryFn: async () => {
      const { data } = await apiClient.GET("/v1/pitches");
      return data ?? [];
    },
  });

  if (pitches.isLoading) {
    return (
      <p className="px-3 py-2 text-xs text-stone-500">Loading chats…</p>
    );
  }

  if (!pitches.data?.length) {
    return null;
  }

  return (
    <ul className="mt-1 flex flex-col gap-0.5">
      {pitches.data.map((pitch) => {
        const href = `/chat?id=${pitch.id}`;
        const active = activeId === pitch.id;
        const label = pitch.title.trim() || "Untitled chat";
        return (
          <li key={pitch.id}>
            <Link
              href={href as `/chat?id=${string}`}
              title={label}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm no-underline transition-colors ${
                active
                  ? "bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] font-medium text-[var(--ink)]"
                  : "text-stone-600 hover:bg-[color-mix(in_srgb,var(--ink)_5%,transparent)] hover:text-[var(--ink)]"
              }`}
            >
              <MessageSquare className="size-3.5 shrink-0 opacity-70" strokeWidth={1.75} />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              {pitch.has_page ? <PitchReadyIcon /> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
