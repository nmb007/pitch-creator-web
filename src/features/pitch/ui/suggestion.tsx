"use client";

import { type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

export function SuggestionList({
  items,
  disabled,
  onSelect,
}: {
  items: ReadonlyArray<{
    id: string;
    label: string;
    icon: LucideIcon;
    prompt: string;
  }>;
  disabled: boolean;
  onSelect: (prompt: string) => void;
}) {
  return (
    <div className="mt-5 flex w-full scroll-fade-x gap-2 overflow-x-auto overscroll-x-contain scrollbar-none">
      {items.map((suggestion) => {
        const Icon = suggestion.icon;
        return (
          <Button
            key={suggestion.id}
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={disabled}
            onClick={() => onSelect(suggestion.prompt)}
          >
            <Icon />
            {suggestion.label}
          </Button>
        );
      })}
    </div>
  );
}
