"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DICTATION_LANGS = ["en-US"] as const;

// Chrome maps "dictation" to the TinyGemma model, which stays unavailable
// unless chrome://flags enables it. "command" is the SODA model Chrome ships
// and can download, and it still returns live partial results.
const DICTATION_QUALITIES = ["dictation", "command"] as const;

type DictationQuality = (typeof DICTATION_QUALITIES)[number];

type DictationPackOptions = {
  langs: readonly string[];
  processLocally: true;
  quality: DictationQuality;
};

type DictationPhase = "idle" | "preparing" | "downloading" | "listening";

export type DictationNotice = {
  tone: "muted" | "error";
  text: string;
};

type Availability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable";

interface DictationSession {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  processLocally: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface DictationConstructor {
  new (): DictationSession;
  available?: (options: DictationPackOptions) => Promise<Availability>;
  install?: (options: DictationPackOptions) => Promise<boolean>;
}

function packOptions(quality: DictationQuality): DictationPackOptions {
  return {
    langs: DICTATION_LANGS,
    processLocally: true,
    quality,
  };
}

async function findOnDevicePack(Ctor: DictationConstructor): Promise<{
  options: DictationPackOptions;
  status: Availability;
} | null> {
  if (!Ctor.available) {
    return null;
  }
  for (const quality of DICTATION_QUALITIES) {
    const options = packOptions(quality);
    try {
      const status = await Ctor.available(options);
      if (
        status === "available" ||
        status === "downloadable" ||
        status === "downloading"
      ) {
        return { options, status };
      }
    } catch {
      continue;
    }
  }
  return null;
}

function getDictationConstructor(): DictationConstructor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const host = window as Window & {
    SpeechRecognition?: DictationConstructor;
    webkitSpeechRecognition?: DictationConstructor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

function readSession(results: SpeechRecognitionResultList): {
  finalText: string;
  interim: string;
} {
  let finalText = "";
  let interim = "";
  for (let index = 0; index < results.length; index += 1) {
    const result = results[index];
    if (!result) {
      continue;
    }
    const text = result[0]?.transcript ?? "";
    if (result.isFinal) {
      finalText += text;
    } else {
      interim += text;
    }
  }
  return { finalText, interim };
}

function joinDictation(base: string, speech: string): string {
  const spoken = speech.replace(/\s+/g, " ").trim();
  if (!spoken) {
    return base;
  }
  if (!base || /\s$/.test(base)) {
    return base + spoken;
  }
  return `${base} ${spoken}`;
}

function messageFor(error: SpeechRecognitionErrorCode): string {
  switch (error) {
    case "not-allowed":
      return "Allow microphone access to dictate.";
    case "audio-capture":
      return "No microphone was found.";
    case "language-not-supported":
    case "service-not-allowed":
      return "On-device dictation isn't available for English on this device.";
    case "network":
      return "On-device dictation couldn't start. Try again.";
    default:
      return "Dictation stopped. Try again.";
  }
}

export function useDictation(
  draft: string,
  onDraftChange: (value: string) => void,
) {
  const [supported, setSupported] = useState(false);
  const [phase, setPhase] = useState<DictationPhase>("idle");
  const [notice, setNotice] = useState<DictationNotice | null>(null);

  const draftRef = useRef(draft);
  const onDraftChangeRef = useRef(onDraftChange);
  const phaseRef = useRef<DictationPhase>("idle");
  const mountedRef = useRef(true);
  const keepListeningRef = useRef(false);
  const acceptResultsRef = useRef(false);
  const runRef = useRef(0);
  const engineRef = useRef<DictationSession | null>(null);
  const baseRef = useRef("");
  const committedRef = useRef("");
  const sessionFinalRef = useRef("");
  const lastEmittedRef = useRef(draft);

  useEffect(() => {
    draftRef.current = draft;
    onDraftChangeRef.current = onDraftChange;
  }, [draft, onDraftChange]);

  useEffect(() => {
    mountedRef.current = true;
    setSupported(getDictationConstructor() !== null);
    return () => {
      mountedRef.current = false;
      keepListeningRef.current = false;
      acceptResultsRef.current = false;
      runRef.current += 1;
      engineRef.current?.abort();
      engineRef.current = null;
    };
  }, []);

  const setPhaseSafe = useCallback((next: DictationPhase) => {
    phaseRef.current = next;
    if (mountedRef.current) {
      setPhase(next);
    }
  }, []);

  const setNoticeSafe = useCallback((next: DictationNotice | null) => {
    if (mountedRef.current) {
      setNotice(next);
    }
  }, []);

  const stop = useCallback(() => {
    runRef.current += 1;
    keepListeningRef.current = false;
    acceptResultsRef.current = false;
    setNoticeSafe(null);
    const engine = engineRef.current;
    engineRef.current = null;
    if (!engine) {
      setPhaseSafe("idle");
      return;
    }
    try {
      engine.stop();
    } catch {
      setPhaseSafe("idle");
    }
  }, [setNoticeSafe, setPhaseSafe]);

  const beginSession = useCallback(() => {
    const Ctor = getDictationConstructor();
    if (!Ctor) {
      setPhaseSafe("idle");
      setNoticeSafe({
        tone: "error",
        text: "On-device dictation isn't available in this browser.",
      });
      return;
    }

    const engine = new Ctor();
    engine.continuous = true;
    engine.interimResults = true;
    engine.lang = "en-US";
    engine.processLocally = true;
    baseRef.current = draftRef.current;
    committedRef.current = "";
    sessionFinalRef.current = "";
    keepListeningRef.current = true;
    acceptResultsRef.current = true;
    engineRef.current = engine;

    engine.onresult = (event) => {
      if (!acceptResultsRef.current) {
        return;
      }
      const { finalText, interim } = readSession(event.results);
      sessionFinalRef.current = finalText;
      const next = joinDictation(
        baseRef.current,
        `${committedRef.current}${finalText}${interim}`,
      );
      lastEmittedRef.current = next;
      onDraftChangeRef.current(next);
    };

    engine.onerror = (event) => {
      if (event.error === "aborted" || event.error === "no-speech") {
        return;
      }
      keepListeningRef.current = false;
      acceptResultsRef.current = false;
      engineRef.current = null;
      setPhaseSafe("idle");
      setNoticeSafe({ tone: "error", text: messageFor(event.error) });
    };

    engine.onend = () => {
      if (!keepListeningRef.current || engineRef.current !== engine) {
        if (engineRef.current === engine) {
          engineRef.current = null;
        }
        setPhaseSafe("idle");
        return;
      }
      acceptResultsRef.current = false;
      committedRef.current += sessionFinalRef.current;
      sessionFinalRef.current = "";
      const settled = joinDictation(baseRef.current, committedRef.current);
      if (settled !== lastEmittedRef.current) {
        lastEmittedRef.current = settled;
        onDraftChangeRef.current(settled);
      }
      acceptResultsRef.current = true;
      try {
        engine.start();
      } catch (error) {
        if (error instanceof DOMException && error.name === "InvalidStateError") {
          return;
        }
        keepListeningRef.current = false;
        acceptResultsRef.current = false;
        engineRef.current = null;
        setPhaseSafe("idle");
        setNoticeSafe({
          tone: "error",
          text: "Dictation stopped unexpectedly. Try again.",
        });
      }
    };

    try {
      engine.start();
    } catch {
      keepListeningRef.current = false;
      acceptResultsRef.current = false;
      engineRef.current = null;
      setPhaseSafe("idle");
      setNoticeSafe({
        tone: "error",
        text: "Dictation couldn't start. Check the microphone and try again.",
      });
      return;
    }
    setNoticeSafe(null);
    setPhaseSafe("listening");
  }, [setNoticeSafe, setPhaseSafe]);

  const toggle = useCallback(async () => {
    if (
      keepListeningRef.current ||
      phaseRef.current === "preparing" ||
      phaseRef.current === "downloading"
    ) {
      stop();
      setPhaseSafe("idle");
      return;
    }

    const runId = runRef.current + 1;
    runRef.current = runId;
    setNoticeSafe(null);

    const Ctor = getDictationConstructor();
    if (!Ctor?.available || !Ctor.install) {
      setNoticeSafe({
        tone: "error",
        text: "On-device dictation isn't available in this browser.",
      });
      return;
    }

    setPhaseSafe("preparing");
    const pack = await findOnDevicePack(Ctor);
    if (runId !== runRef.current) {
      return;
    }
    if (!pack) {
      setPhaseSafe("idle");
      setNoticeSafe({
        tone: "error",
        text: "On-device dictation isn't available in this browser.",
      });
      return;
    }

    if (pack.status !== "available") {
      setPhaseSafe("downloading");
      setNoticeSafe({ tone: "muted", text: "Downloading the speech model…" });
      let installed = false;
      try {
        installed = (await Ctor.install?.(pack.options)) ?? false;
      } catch {
        installed = false;
      }
      if (runId !== runRef.current) {
        return;
      }
      if (!installed) {
        setPhaseSafe("idle");
        setNoticeSafe({
          tone: "error",
          text: "The speech model couldn't be installed. Try again.",
        });
        return;
      }
    }

    if (runId !== runRef.current) {
      return;
    }
    beginSession();
  }, [beginSession, setNoticeSafe, setPhaseSafe, stop]);

  const notifyManualEdit = useCallback((value: string) => {
    if (!keepListeningRef.current) {
      return;
    }
    if (value === lastEmittedRef.current) {
      return;
    }
    acceptResultsRef.current = false;
    baseRef.current = value;
    committedRef.current = "";
    sessionFinalRef.current = "";
    lastEmittedRef.current = value;
    const engine = engineRef.current;
    if (!engine) {
      return;
    }
    try {
      engine.stop();
    } catch {
      // The session end handler restarts listening from the edited text.
    }
  }, []);

  return {
    supported,
    phase,
    notice,
    toggle,
    stop,
    notifyManualEdit,
  };
}
