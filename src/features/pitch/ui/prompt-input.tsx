"use client";

import { ArrowUpIcon, Loader2Icon, MicIcon, PaperclipIcon, SquareIcon, XIcon } from "lucide-react";
import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
} from "react";

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { useDictation } from "@/features/pitch/use-dictation";

export function PromptInput({
  draft,
  onDraftChange,
  onSubmit,
  disabled,
  placeholder,
  textareaRef,
  accessory,
  file,
  onFileChange,
  fileAccept,
}: {
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  disabled: boolean;
  placeholder: string;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  accessory?: ReactNode;
  file?: File | null;
  onFileChange?: (file: File | null) => void;
  fileAccept?: string;
}) {
  const localFileRef = useRef<HTMLInputElement>(null);
  const dictation = useDictation(draft, onDraftChange);
  const canAttach = typeof onFileChange === "function";
  const canSend = !disabled && (Boolean(draft.trim()) || Boolean(file));
  const dictating = dictation.phase === "listening";
  const preparingDictation =
    dictation.phase === "preparing" || dictation.phase === "downloading";
  const dictationLabel = dictating
    ? "Stop dictation"
    : preparingDictation
      ? "Cancel dictation"
      : "Start dictation";

  useEffect(() => {
    if (disabled) {
      dictation.stop();
    }
  }, [disabled, dictation.stop]);

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      dictation.stop();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    dictation.stop();
    onSubmit(event);
  }

  return (
    <form onSubmit={handleSubmit}>
      {canAttach ? (
        <input
          ref={localFileRef}
          type="file"
          accept={fileAccept}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) =>
            onFileChange?.(event.target.files?.[0] ?? null)
          }
        />
      ) : null}
      <InputGroup className="h-auto rounded-[1.5rem] bg-white">
        {file ? (
          <InputGroupAddon align="block-start" className="border-0">
            <Attachment size="sm" state="done">
              <AttachmentMedia>
                <PaperclipIcon />
              </AttachmentMedia>
              <AttachmentContent>
                <AttachmentTitle>{file.name}</AttachmentTitle>
              </AttachmentContent>
              <AttachmentActions>
                <AttachmentAction
                  type="button"
                  aria-label="Remove file"
                  onClick={() => {
                    onFileChange?.(null);
                    if (localFileRef.current) {
                      localFileRef.current.value = "";
                    }
                  }}
                >
                  <XIcon />
                </AttachmentAction>
              </AttachmentActions>
            </Attachment>
          </InputGroupAddon>
        ) : null}
        <InputGroupTextarea
          ref={textareaRef}
          value={draft}
          onChange={(event) => {
            const value = event.target.value;
            onDraftChange(value);
            dictation.notifyManualEdit(value);
          }}
          onKeyDown={onKeyDown}
          placeholder={dictating && !draft ? "Listening…" : placeholder}
          disabled={disabled}
          rows={1}
          className="min-h-10 max-h-32 p-3"
        />
        <InputGroupAddon align="block-end" className="border-0">
          {accessory}
          {canAttach ? (
            <InputGroupButton
              type="button"
              size="icon-sm"
              variant="outline"
              className="rounded-full"
              aria-label="Attach files"
              disabled={disabled}
              onClick={() => localFileRef.current?.click()}
            >
              <PaperclipIcon />
            </InputGroupButton>
          ) : null}
          <div className="ml-auto flex cursor-pointer items-center gap-2">
            {dictation.supported ? (
              <InputGroupButton
                type="button"
                size="icon-sm"
                variant={dictating ? "default" : "outline"}
                className={`cursor-pointer rounded-full ${dictating ? "bg-red-700 text-white hover:bg-red-800" : ""}`}
                aria-label={dictationLabel}
                title={dictationLabel}
                aria-pressed={dictating}
                disabled={disabled}
                onClick={() => {
                  void dictation.toggle();
                }}
              >
                {preparingDictation ? (
                  <Loader2Icon className="animate-spin" />
                ) : dictating ? (
                  <SquareIcon />
                ) : (
                  <MicIcon />
                )}
              </InputGroupButton>
            ) : null}
            <InputGroupButton
              type="submit"
              size="icon-sm"
              variant="default"
              className="cursor-pointer rounded-full"
              disabled={!canSend}
              aria-label="Send"
              title="Send"
            >
              <ArrowUpIcon />
            </InputGroupButton>
          </div>
        </InputGroupAddon>
      </InputGroup>
      {dictation.notice ? (
        <p
          role={dictation.notice.tone === "error" ? "alert" : "status"}
          className={`mt-2 px-1 text-sm ${
            dictation.notice.tone === "error" ? "text-red-700" : "text-stone-500"
          }`}
        >
          {dictation.notice.text}
        </p>
      ) : null}
    </form>
  );
}
