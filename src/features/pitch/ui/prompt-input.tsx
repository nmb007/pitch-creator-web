"use client";

import { ArrowUpIcon, PaperclipIcon, XIcon } from "lucide-react";
import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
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
  const canAttach = typeof onFileChange === "function";
  const canSend = !disabled && (Boolean(draft.trim()) || Boolean(file));

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form onSubmit={onSubmit}>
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
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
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
          <InputGroupButton
            type="submit"
            size="icon-sm"
            variant="default"
            className="ml-auto rounded-full"
            disabled={!canSend}
            aria-label="Send"
          >
            <ArrowUpIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
