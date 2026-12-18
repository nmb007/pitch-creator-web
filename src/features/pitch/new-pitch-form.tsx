"use client";

import { useQueryClient } from "@tanstack/react-query";
import { FileText, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { stashOpeningText } from "@/features/pitch/opening-storage";
import { PromptInput } from "@/features/pitch/ui/prompt-input";
import { SuggestionList } from "@/features/pitch/ui/suggestion";
import { apiClient } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";

const SUGGESTIONS = [
  {
    id: "rfp",
    label: "Paste an RFP or brief",
    icon: FileText,
    prompt: "Here is an RFP / brief to pitch against:\n\n",
  },
  {
    id: "brand",
    label: "Find studies on fintech or digital payments",
    icon: Search,
    prompt: "Find case studies on fintech or digital payments",
  },
] as const;

export function NewPitchForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canSubmit = !busy && message.trim().length > 0;

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const response = await apiClient.POST("/v1/pitches", {
        body: { message: message.trim() },
      });
      const data = response.data;
      if (!data) {
        throw new Error("The pitch could not be started.");
      }
      const opening = data.opening_text?.trim() || message.trim();
      if (opening) {
        stashOpeningText(data.id, opening);
      }
      await queryClient.invalidateQueries({ queryKey: ["pitches"] });
      router.replace(`/chat?id=${data.id}`);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : caught instanceof Error
            ? caught.message
            : "The pitch could not be started.",
      );
      setBusy(false);
    }
  }

  function applySuggestion(prompt: string) {
    setMessage(prompt);
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    requestAnimationFrame(() => {
      const len = prompt.length;
      el.setSelectionRange(len, len);
    });
  }

  return (
    <div className="flex w-full flex-col items-center">
      <h1 className="text-center text-3xl font-medium tracking-tight text-stone-800">
        Ready when you are.
      </h1>

      <div className="mt-8 w-full">
        <PromptInput
          draft={message}
          onDraftChange={setMessage}
          onSubmit={onSubmit}
          disabled={busy}
          placeholder="Describe your requirements"
          textareaRef={textareaRef}
        />
        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
        {busy ? <p className="mt-3 text-sm text-stone-500">Opening the chat…</p> : null}
      </div>

      <SuggestionList
        items={SUGGESTIONS}
        disabled={busy}
        onSelect={applySuggestion}
      />
    </div>
  );
}
