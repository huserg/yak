"use client";

import { Mic } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

// Minimal surface of the Web Speech API we rely on.
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};
type SpeechResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

// Dictation button backed by the browser's speech recognition.
// Hidden when the browser does not support it (e.g. Firefox).
function speechCtor() {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
    | (new () => SpeechRecognitionLike)
    | undefined;
}

// Speech support never changes during a session.
function subscribeNever() {
  return () => {};
}

export function MicButton({
  onText,
  className,
}: {
  onText: (text: string) => void;
  className?: string;
}) {
  const Ctor = useSyncExternalStore(subscribeNever, speechCtor, () => undefined);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  });

  useEffect(() => {
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "fr-FR";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      const text = Array.from(event.results, (r) => r[0].transcript)
        .join(" ")
        .trim();
      if (text) onTextRef.current(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    return () => rec.abort();
  }, [Ctor]);

  if (!Ctor) return null;

  return (
    <button
      type="button"
      aria-label={listening ? "Arrêter la dictée" : "Dicter"}
      title={listening ? "Arrêter la dictée" : "Dicter"}
      onClick={() => {
        if (!recRef.current) return;
        if (listening) {
          recRef.current.stop();
        } else {
          recRef.current.start();
          setListening(true);
        }
      }}
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground transition-colors hover:bg-muted",
        listening &&
          "animate-pulse border-destructive bg-destructive/10 text-destructive",
        className,
      )}
    >
      <Mic className="size-4" />
    </button>
  );
}
