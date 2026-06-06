export type AnnounceKind = "polite" | "assertive";

export function announce(text: string, kind: AnnounceKind = "polite"): void {
  if (typeof document === "undefined") return;
  const id = kind === "assertive" ? "aria-assertive" : "aria-polite";
  const node = document.getElementById(id);
  if (!node) return;
  if (kind === "polite") {
    node.textContent = "";
    setTimeout(() => {
      node.textContent = text;
    }, 30);
  } else {
    node.textContent = text;
  }
}

export function speak(text: string, lang = "es-ES"): void {
  if (typeof window === "undefined") return;
  const synth = window.speechSynthesis;
  if (!synth) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    synth.cancel();
    synth.speak(u);
  } catch {
    /* ignore */
  }
}
