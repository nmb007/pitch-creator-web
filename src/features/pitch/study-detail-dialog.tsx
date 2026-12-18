"use client";

import { useQuery } from "@tanstack/react-query";
import { Building2, FolderOpen, Loader2 } from "lucide-react";

import { StudySectionsBody } from "@/features/pitch/study-sections";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiClient } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";

export function StudyDetailDialog({
  studyId,
  onClose,
}: {
  studyId: string | null;
  onClose: () => void;
}) {
  const open = studyId !== null;
  const study = useQuery({
    queryKey: ["study", studyId],
    enabled: open && Boolean(studyId),
    queryFn: async () => {
      const { data } = await apiClient.GET("/v1/studies/{study_id}", {
        params: { path: { study_id: studyId ?? "" } },
      });
      if (!data) {
        throw new Error("Case study details were empty.");
      }
      return data;
    },
  });

  const errorMessage =
    study.error instanceof ApiError
      ? study.error.message
      : study.error instanceof Error
        ? study.error.message
        : study.isError
          ? "The case study could not be loaded."
          : null;

  const section = study.data?.section?.trim() || null;
  const clientName = study.data?.client_name?.trim() || null;
  const hasMeta = Boolean(section || clientName);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent className="flex max-h-[min(88vh,44rem)] w-full flex-col gap-0 overflow-hidden border-stone-200 p-0 shadow-xl sm:max-w-2xl">
        <div
          className="h-1.5 shrink-0 bg-[var(--accent)]"
          aria-hidden
        />
        <DialogHeader className="shrink-0 gap-3 bg-[color-mix(in_srgb,var(--paper)_70%,white)] px-6 py-5 pr-14">
          <DialogTitle className="text-xl leading-snug font-semibold tracking-tight text-stone-900">
            {study.isLoading ? "Loading case study…" : (study.data?.title ?? "Case study")}
          </DialogTitle>
          {hasMeta ? (
            <DialogDescription className="flex flex-col gap-2.5 text-sm">
              {section ? (
                <span className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-stone-700 ring-1 ring-stone-200">
                  <FolderOpen
                    className="size-3.5 shrink-0 text-[var(--accent)]"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <span className="truncate">{section}</span>
                </span>
              ) : null}
              {clientName ? (
                <span className="inline-flex items-center gap-1.5 text-stone-600">
                  <Building2
                    className="size-3.5 shrink-0 text-stone-400"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <span>
                    <span className="text-stone-500">Client: </span>
                    <span className="font-medium text-stone-800">{clientName}</span>
                  </span>
                </span>
              ) : null}
            </DialogDescription>
          ) : (
            <DialogDescription className="sr-only">
              Full case study details
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto bg-white px-6 py-5">
          {study.isLoading ? (
            <div className="flex flex-col gap-5" aria-busy="true">
              <div className="flex items-center gap-3 text-sm text-stone-500">
                <Loader2
                  className="size-4 shrink-0 animate-spin text-[var(--accent)]"
                  strokeWidth={2}
                  aria-hidden
                />
                Loading case study…
              </div>
              <div className="flex flex-col gap-4">
                <div className="h-3 w-24 rounded bg-stone-100" />
                <div className="h-16 rounded-lg bg-stone-50" />
                <div className="h-3 w-20 rounded bg-stone-100" />
                <div className="h-20 rounded-lg bg-stone-50" />
              </div>
            </div>
          ) : errorMessage ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-sm text-red-800">{errorMessage}</p>
            </div>
          ) : study.data ? (
            <StudySectionsBody study={study.data} />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
