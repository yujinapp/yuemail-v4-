interface SpeechRecResult {
  isFinal: boolean;
  transcript: string;
}

type SpeechRecHandler = (r: SpeechRecResult) => void;

interface SpeechRecLike {
  start(): void;
  stop(): void;
  abort(): void;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: unknown) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: { new (): SpeechRecLike };
    webkitSpeechRecognition?: { new (): SpeechRecLike };
  }
}

export function isSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    (typeof window.SpeechRecognition !== "undefined" ||
      typeof window.webkitSpeechRecognition !== "undefined")
  );
}

export function createRecognizer(handler: SpeechRecHandler): {
  start: () => void;
  stop: () => void;
} | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  if (!Ctor) return null;
  let active = false;
  const rec = new Ctor();
  rec.lang = "es-ES";
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (event: unknown) => {
    const e = event as {
      resultIndex: number;
      results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
    };
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (!r) continue;
      const first = r[0];
      if (!first) continue;
      handler({ isFinal: r.isFinal === true, transcript: first.transcript });
    }
  };
  rec.onerror = () => {
    /* swallow */
  };
  rec.onend = () => {
    if (active) {
      try {
        rec.start();
      } catch {
        /* ignore */
      }
    }
  };
  return {
    start() {
      if (active) return;
      active = true;
      try {
        rec.start();
      } catch {
        /* ignore */
      }
    },
    stop() {
      active = false;
      try {
        rec.stop();
      } catch {
        /* ignore */
      }
    },
  };
}
