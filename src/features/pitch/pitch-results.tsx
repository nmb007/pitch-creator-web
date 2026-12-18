"use client";

import { HumanMessage, type AIMessage, type BaseMessage } from "@langchain/core/messages";
import {
  type AssembledToolCall,
  STREAM_CONTROLLER,
  useStream,
  useToolCalls,
} from "@langchain/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Copy,
  ExternalLink,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type RefObject,
} from "react";

import { type MatchItem } from "@/features/pitch/chat-types";
import { messageText, reasoningSegments } from "@/features/pitch/message-text";
import { takeOpeningText } from "@/features/pitch/opening-storage";
import { StudyDetailDialog } from "@/features/pitch/study-detail-dialog";
import { StudyMatchCards } from "@/features/pitch/study-match-card";
import { ToolCard, toolCallsForMessage } from "@/features/pitch/tool-card";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
} from "@/features/pitch/ui/message-scroller";
import { PromptInput } from "@/features/pitch/ui/prompt-input";
import { Reasoning, ThinkingIndicator } from "@/features/pitch/ui/reasoning";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  Message,
  MessageContent,
  MessageFooter,
} from "@/components/ui/message";
import { apiClient } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";
import { env } from "@/shared/config/env";
import {
  getServerSnapshot,
  getSnapshot,
  subscribe,
} from "@/shared/session/session-store";
import { MarkdownBody } from "@/shared/ui/markdown-body";

/** Aegra rejects LangGraph SDK `select` values like `kwargs` with 422. */
const AEGRA_RUN_SELECT = new Set([
  "run_id",
  "thread_id",
  "assistant_id",
  "status",
  "input",
  "output",
  "error_message",
  "config",
  "context",
  "user_id",
  "created_at",
  "updated_at",
]);

function aegraFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const raw =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
  if (!raw.includes("/runs?") || !raw.includes("select=")) {
    return fetch(input, init);
  }
  const url = new URL(raw);
  const requested = url.searchParams.getAll("select");
  const allowed = requested.filter((field) => AEGRA_RUN_SELECT.has(field));
  if (allowed.length === requested.length) {
    return fetch(input, init);
  }
  url.searchParams.delete("select");
  for (const field of allowed) {
    url.searchParams.append("select", field);
  }
  return fetch(url.toString(), init);
}

function dayKey(iso: string) {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function sameCalendarDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDayLabel(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (sameCalendarDay(date, today)) {
    return "Today";
  }
  if (sameCalendarDay(date, yesterday)) {
    return "Yesterday";
  }
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

function formatMessageTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Prefer the thread-history timestamp from the stream engine. The public
 * `useMessageMetadata` hook only exposes fork metadata now, so day labels
 * must read `getMessagesMetadata` from the controller.
 */
function messageCreatedAt(
  stream: ReturnType<typeof useStream>,
  message: BaseMessage | undefined,
): string | null {
  if (!message) {
    return null;
  }
  const engine = stream[STREAM_CONTROLLER] as {
    getMessagesMetadata?: (
      message: BaseMessage,
      index?: number,
    ) => { firstSeenState?: { created_at?: string | null } | undefined } | undefined;
  };
  const created = engine.getMessagesMetadata?.(message)?.firstSeenState?.created_at;
  return typeof created === "string" && created.length > 0 ? created : null;
}

function isVisibleMessage(message: BaseMessage): boolean {
  const type = message.getType();
  if (type === "human" || type === "ai") {
    return true;
  }
  return false;
}

/** True once the turn has streamed assistant text, reasoning, or a tool card. */
function hasAssistantProgress(
  messages: BaseMessage[],
  toolCalls: AssembledToolCall[],
): boolean {
  if (toolCalls.some((call) => call.status === "running")) {
    return true;
  }
  let lastHuman = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.getType() === "human") {
      lastHuman = i;
      break;
    }
  }
  const afterHuman = lastHuman >= 0 ? messages.slice(lastHuman + 1) : messages;
  for (const message of afterHuman) {
    if (message.getType() !== "ai") {
      continue;
    }
    if (messageText(message).trim()) {
      return true;
    }
    if (reasoningSegments(message).length > 0) {
      return true;
    }
    const ai = message as AIMessage;
    if ((ai.tool_calls?.length ?? 0) > 0) {
      return true;
    }
  }
  return false;
}

function splitAroundPitchReply(
  messages: BaseMessage[],
): { before: BaseMessage[]; after: BaseMessage[] } {
  const splitAt = messages.findIndex(
    (message) =>
      message.getType() === "ai" && messageText(message).includes("/pitch/view?"),
  );
  if (splitAt < 0) {
    return { before: messages, after: [] };
  }
  return {
    before: messages.slice(0, splitAt),
    after: messages.slice(splitAt),
  };
}

function DayLabel({ label }: { label: string }) {
  return (
    <div className="flex justify-center py-1">
      <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

function TranscriptEntry({
  stream,
  message,
  prevMessage,
  messageId,
  fallbackCreatedAt,
  toolCalls,
  matches,
  matchesLoading,
  selectedStudyIds,
  hasPage,
  busy,
  reasoningRunning,
  onToggleStudy,
  onGenerate,
  onOpenStudy,
}: {
  stream: ReturnType<typeof useStream>;
  message: BaseMessage;
  prevMessage?: BaseMessage | undefined;
  messageId: string;
  fallbackCreatedAt?: string | null;
  toolCalls: AssembledToolCall[];
  matches: MatchItem[];
  matchesLoading?: boolean;
  selectedStudyIds: string[];
  hasPage: boolean;
  busy: boolean;
  reasoningRunning?: boolean;
  onToggleStudy: (studyId: string, next: boolean) => void;
  onGenerate: () => void;
  onOpenStudy: (studyId: string) => void;
}) {
  const createdAt =
    messageCreatedAt(stream, message) ?? fallbackCreatedAt ?? null;
  const prevCreatedAt = prevMessage
    ? messageCreatedAt(stream, prevMessage) ?? fallbackCreatedAt ?? null
    : null;
  const showDay =
    Boolean(createdAt) &&
    (!prevCreatedAt || dayKey(prevCreatedAt) !== dayKey(createdAt!));
  const dayLabel = showDay && createdAt ? formatDayLabel(createdAt) : null;
  const timeLabel = createdAt ? formatMessageTime(createdAt) : null;

  const type = message.getType();
  if (type === "human") {
    const text = messageText(message);
    if (!text.trim()) {
      return null;
    }
    return (
      <MessageScrollerItem messageId={messageId}>
        {dayLabel ? <DayLabel label={dayLabel} /> : null}
        <Message align="end">
          <MessageContent>
            <Bubble align="end" variant="muted">
              <BubbleContent>
                <MarkdownBody content={text} />
              </BubbleContent>
            </Bubble>
            {timeLabel ? <MessageFooter>{timeLabel}</MessageFooter> : null}
          </MessageContent>
        </Message>
      </MessageScrollerItem>
    );
  }

  if (type !== "ai") {
    return null;
  }

  const ai = message as AIMessage;
  const prose = messageText(message);
  const reasoning = reasoningSegments(message);
  const calls = toolCallsForMessage(
    (ai.tool_calls ?? []).map((call) => call.id),
    toolCalls,
  );

  return (
    <MessageScrollerItem messageId={messageId}>
      {dayLabel ? <DayLabel label={dayLabel} /> : null}
      <Message>
        <MessageContent className="gap-2">
          <Reasoning segments={reasoning} running={Boolean(reasoningRunning)} />
          {prose.trim() ? (
            <Bubble variant="secondary">
              <BubbleContent>
                <MarkdownBody content={prose} />
              </BubbleContent>
            </Bubble>
          ) : null}
          {calls.map((call) => (
            <ToolCard
              key={call.callId}
              call={call}
              matches={matches}
              matchesLoading={Boolean(matchesLoading)}
              selectedStudyIds={selectedStudyIds}
              hasPage={hasPage}
              busy={busy}
              onToggleStudy={onToggleStudy}
              onGenerate={onGenerate}
              onOpenStudy={onOpenStudy}
            />
          ))}
          {timeLabel ? <MessageFooter>{timeLabel}</MessageFooter> : null}
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  );
}

export function PitchResults() {
  const params = useSearchParams();
  const pitchId = params.get("id");
  const queryClient = useQueryClient();
  const session = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const [selectedStudyIds, setSelectedStudyIds] = useState<string[]>([]);
  const [selectionHydrated, setSelectionHydrated] = useState(false);
  const [hasPage, setHasPage] = useState(false);
  const [openStudyId, setOpenStudyId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const openingSubmittedRef = useRef<string | null>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);

  const defaultHeaders = useMemo(() => {
    const token = session?.token;
    if (!token) {
      return undefined;
    }
    return { Authorization: `Bearer ${token}` };
  }, [session?.token]);

  const stream = useStream({
    apiUrl: env.aegraUrl,
    assistantId: "pitch",
    threadId: pitchId,
    defaultHeaders,
    // Aegra is not LangGraph Platform: server queue probes `select=kwargs` (422)
    // and watchThread hits GET /threads/{id}/stream (route missing → 404).
    queue: "local",
    watchThread: false,
    fetch: aegraFetch,
    onCompleted: () => {
      if (!pitchId) {
        return;
      }
      void queryClient.invalidateQueries({ queryKey: ["pitch", pitchId] });
      void queryClient.invalidateQueries({ queryKey: ["pitch-page", pitchId] });
      void queryClient.invalidateQueries({ queryKey: ["matches", pitchId] });
      void queryClient.invalidateQueries({ queryKey: ["pitches"] });
    },
  });

  useEffect(() => {
    if (!stream.error) {
      return;
    }
    setError(
      stream.error instanceof Error
        ? stream.error.message
        : "The conversation failed.",
    );
  }, [stream.error]);

  const toolCalls = useToolCalls(stream);
  const visibleMessages = useMemo(
    () => stream.messages.filter(isVisibleMessage),
    [stream.messages],
  );

  const busy = stream.isLoading;
  const showThinking = busy && !hasAssistantProgress(visibleMessages, toolCalls);
  const lastVisibleId =
    visibleMessages.length > 0
      ? visibleMessages[visibleMessages.length - 1]?.id
      : undefined;

  const pitch = useQuery({
    queryKey: ["pitch", pitchId],
    enabled: Boolean(pitchId),
    queryFn: async () => {
      const { data } = await apiClient.GET("/v1/pitches/{pitch_id}", {
        params: { path: { pitch_id: pitchId ?? "" } },
      });
      if (!data) {
        throw new Error("Pitch was empty.");
      }
      return data;
    },
  });

  // Always fetch matches for this pitch. Recommend cards use this list (not tool JSON).
  // Do not mirror into useState — a pitchId reset effect used to clear matches after
  // cache hydration, and structural sharing then skipped the sync effect forever.
  const matchQuery = useQuery({
    queryKey: ["matches", pitchId],
    enabled: Boolean(pitchId),
    queryFn: async () => {
      const { data } = await apiClient.GET("/v1/pitches/{pitch_id}/matches", {
        params: { path: { pitch_id: pitchId ?? "" } },
      });
      return (data ?? []) as MatchItem[];
    },
  });

  const matches = matchQuery.data ?? [];
  const matchesLoading = matchQuery.isPending && matches.length === 0;

  useEffect(() => {
    if (!pitch.data) {
      return;
    }
    setHasPage(Boolean(pitch.data.has_page));
  }, [pitch.data]);

  useEffect(() => {
    if (matchQuery.data === undefined || selectionHydrated) {
      return;
    }
    setSelectedStudyIds(
      matchQuery.data
        .filter((row) => row.selected)
        .map((row) => String(row.study_id)),
    );
    setSelectionHydrated(true);
  }, [matchQuery.data, selectionHydrated]);

  useEffect(() => {
    if (stream.interrupt && pitchId) {
      // Allow re-hydration of selected flags when a new shortlist lands.
      setSelectionHydrated(false);
      void queryClient.invalidateQueries({ queryKey: ["matches", pitchId] });
      void queryClient.invalidateQueries({ queryKey: ["pitch", pitchId] });
    }
  }, [stream.interrupt, pitchId, queryClient]);

  useEffect(() => {
    if (!pitchId || openingSubmittedRef.current === pitchId) {
      return;
    }
    const opening = takeOpeningText(pitchId);
    if (!opening) {
      return;
    }
    openingSubmittedRef.current = pitchId;
    void stream.hydrationPromise.then(() => {
      void stream.submit({
        messages: [new HumanMessage(opening)],
      });
    });
  }, [pitchId, stream]);

  useEffect(() => {
    if (busy || !pitchId || pitch.isError) {
      return;
    }
    if (pitch.isPending || stream.isThreadLoading) {
      return;
    }
    composerRef.current?.focus();
  }, [busy, pitchId, pitch.isPending, pitch.isError, stream.isThreadLoading]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current != null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const toggleStudy = useCallback((studyId: string, next: boolean) => {
    setSelectedStudyIds((current) => {
      if (next) {
        return current.includes(studyId) ? current : [...current, studyId];
      }
      return current.filter((id) => id !== studyId);
    });
  }, []);

  const openStudy = useCallback((studyId: string) => {
    setOpenStudyId(studyId);
  }, []);

  async function generatePitch() {
    if (!pitchId || selectedStudyIds.length === 0 || busy || hasPage) {
      return;
    }
    setError(null);
    try {
      await apiClient.PUT("/v1/pitches/{pitch_id}/selection", {
        params: { path: { pitch_id: pitchId } },
        body: { study_ids: selectedStudyIds },
      });
      // respond() resolves when the resume run is queued, not when generate
      // finishes. Keep hasPage false until GET pitch reports has_page (via
      // onCompleted → invalidate → pitch.data sync).
      await stream.respond(selectedStudyIds);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : caught instanceof Error
            ? caught.message
            : "The pitch could not be generated.",
      );
    }
  }

  async function sendFollowUp(event: FormEvent, scrollToEnd?: () => void) {
    event.preventDefault();
    if (!pitchId || !draft.trim() || busy) {
      return;
    }
    const text = draft.trim();
    setDraft("");
    setError(null);
    // Re-engage live-edge follow before the new turn lands.
    scrollToEnd?.();
    try {
      await stream.submit({
        messages: [new HumanMessage(text)],
      });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "The message could not be sent.",
      );
    }
  }

  async function copyPitchLink() {
    if (!pitchId) {
      return;
    }
    const path = `/pitch/view?id=${pitchId}`;
    const absoluteUrl = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopied(true);
      if (copiedTimerRef.current != null) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setError("Could not copy the pitch link. Please copy it from the address bar.");
    }
  }

  if (!pitchId) {
    return <p>This page needs a pitch id.</p>;
  }
  if (pitch.isPending || stream.isThreadLoading) {
    return <p>Loading the conversation…</p>;
  }
  if (pitch.isError) {
    return <p className="text-red-700">The pitch could not be loaded.</p>;
  }

  const { before: messagesBeforeStudies, after: messagesAfterStudies } =
    splitAroundPitchReply(visibleMessages);

  const pitchPagePath = `/pitch/view?id=${pitchId}`;

  const fallbackCreatedAt = pitch.data?.created_at ?? null;

  function renderSlice(slice: BaseMessage[], fullList: BaseMessage[]) {
    return slice.map((message) => {
      const fullIndex = fullList.findIndex((row) => row.id === message.id);
      const prev = fullIndex > 0 ? fullList[fullIndex - 1] : undefined;
      const messageId = message.id ?? `${message.getType()}-${fullIndex}`;
      return (
        <TranscriptEntry
          key={messageId}
          stream={stream}
          message={message}
          prevMessage={prev}
          messageId={messageId}
          fallbackCreatedAt={fallbackCreatedAt}
          toolCalls={toolCalls}
          matches={matches}
          matchesLoading={matchesLoading}
          selectedStudyIds={selectedStudyIds}
          hasPage={hasPage}
          busy={busy}
          reasoningRunning={
            busy &&
            message.getType() === "ai" &&
            message.id === lastVisibleId
          }
          onToggleStudy={toggleStudy}
          onGenerate={() => void generatePitch()}
          onOpenStudy={openStudy}
        />
      );
    });
  }

  const showFallbackStudies =
    matches.length > 0 &&
    messagesAfterStudies.length > 0 &&
    !visibleMessages.some((message) => {
      if (message.getType() !== "ai") return false;
      const ids = (message as AIMessage).tool_calls?.map((c) => c.id) ?? [];
      return toolCallsForMessage(ids, toolCalls).some(
        (call) => call.name === "recommend_pitch_studies",
      );
    });

  return (
    <main className="flex h-[calc(100vh-4rem)] flex-col">
      <header className="mb-4 shrink-0 border-b border-stone-300 bg-[var(--paper)] pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-stone-800">
            {pitch.data?.title || "Pitch chat"}
          </h1>
          {hasPage ? (
            <div className="flex items-center gap-2">
              <a
                href={pitchPagePath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-medium text-white no-underline transition-opacity hover:opacity-90"
              >
                Open Pitch
                <ExternalLink className="size-3.5" strokeWidth={2} aria-hidden />
              </a>
              <button
                type="button"
                onClick={() => void copyPitchLink()}
                className="inline-flex min-w-[7rem] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
              >
                <Copy className="size-3.5" strokeWidth={2} aria-hidden />
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <MessageScrollerProvider autoScroll defaultScrollPosition="end">
        <MessageScroller className="min-h-0 flex-1">
          <MessageScrollerViewport>
            <MessageScrollerContent>
              {renderSlice(messagesBeforeStudies, visibleMessages)}

              {showFallbackStudies ? (
                <MessageScrollerItem messageId="suggested-studies">
                  <section className="mt-2">
                    <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h2 className="text-sm font-medium text-stone-600">
                        Suggested studies
                      </h2>
                      {!hasPage ? (
                        <p className="text-xs text-stone-500">
                          Select the ones to include, then generate a pitch.
                        </p>
                      ) : null}
                    </div>
                    <StudyMatchCards
                      matches={matches}
                      selectedStudyIds={selectedStudyIds}
                      hasPage={hasPage}
                      onToggle={toggleStudy}
                      busy={busy}
                      onGenerate={() => void generatePitch()}
                      onOpenStudy={openStudy}
                    />
                  </section>
                </MessageScrollerItem>
              ) : null}

              {renderSlice(messagesAfterStudies, visibleMessages)}

              {showThinking ? (
                <MessageScrollerItem messageId="thinking">
                  <ThinkingIndicator />
                </MessageScrollerItem>
              ) : null}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
          <MessageScrollerButton direction="start" />
        </MessageScroller>

        <FollowUpComposer
          draft={draft}
          onDraftChange={setDraft}
          onSubmit={sendFollowUp}
          disabled={busy}
          textareaRef={composerRef}
          error={error}
        />
      </MessageScrollerProvider>

      <StudyDetailDialog
        studyId={openStudyId}
        onClose={() => setOpenStudyId(null)}
      />
    </main>
  );
}

function FollowUpComposer({
  draft,
  onDraftChange,
  onSubmit,
  disabled,
  textareaRef,
  error,
}: {
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: (event: FormEvent, scrollToEnd?: () => void) => void | Promise<void>;
  disabled: boolean;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  error: string | null;
}) {
  const { scrollToEnd } = useMessageScroller();
  return (
    <div className="mt-auto shrink-0 border-t border-stone-300 bg-[var(--paper)] pt-3">
      <PromptInput
        draft={draft}
        onDraftChange={onDraftChange}
        onSubmit={(event) => {
          void onSubmit(event, () => {
            scrollToEnd({ behavior: "smooth" });
          });
        }}
        disabled={disabled}
        placeholder="Continue the conversation…"
        textareaRef={textareaRef}
      />
      {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
    </div>
  );
}