export type VoiceIntent =
  | { kind: "new_document" }
  | { kind: "open_document"; query: string }
  | { kind: "save_signature" }
  | { kind: "sign_document" }
  | { kind: "start_dictation" }
  | { kind: "stop_dictation" }
  | { kind: "send_to"; email: string }
  | { kind: "read_inbox" }
  | { kind: "mute_mic" }
  | { kind: "unknown"; raw: string };

const FILLER = new Set([
  "por",
  "favor",
  "ahora",
  "ya",
  "che",
  "dale",
  "eh",
  "emm",
  "mmm",
  "este",
  "asi",
  "que",
  "y",
  "de",
  "la",
  "el",
]);

export function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036F]/g, "");
}

export function normalize(input: string): string {
  return stripAccents(input)
    .toLowerCase()
    .replace(/[^\w@.\s\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(input: string): string[] {
  return normalize(input)
    .split(" ")
    .filter((t) => t.length > 0)
    .filter((t) => !FILLER.has(t));
}

function joined(input: string): string {
  return tokens(input).join(" ");
}

export function extractEmail(input: string): string | null {
  /* Substitute spoken "arroba"/"punto" with @ / . on the lowered
   * + accent-stripped text. DO NOT collapse all whitespace -- the
   * regex below picks up the email via word boundaries; gluing the
   * sentence verbs to the local-part is the bug we're fixing. */
  const lower = stripAccents(input).toLowerCase();
  const cleaned = lower
    .replace(/\s+arroba\s+/g, "@")
    .replace(/\s+punto\s+/g, ".")
    .replace(/\barroba\b/g, "@")
    .replace(/\bpunto\b/g, ".");
  const m = cleaned.match(/[a-z0-9._+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/);
  return m ? m[0].toLowerCase() : null;
}

export function parseVoice(input: string): VoiceIntent {
  if (!input || !input.trim()) return { kind: "unknown", raw: input };
  const j = joined(input);

  if (/(^|\s)(nuevo documento|documento nuevo)(\s|$)/.test(j)) {
    return { kind: "new_document" };
  }

  if (/(^|\s)(guardar firma|guarda firma|grabar firma)(\s|$)/.test(j)) {
    return { kind: "save_signature" };
  }

  if (/(^|\s)(firmar|firma)(\s|$)/.test(j) && !/guardar/.test(j)) {
    return { kind: "sign_document" };
  }

  if (
    /(^|\s)(iniciar dictado|empezar dictado|comenzar dictado|dictado)(\s|$)/.test(
      j,
    ) &&
    !/fin/.test(j)
  ) {
    return { kind: "start_dictation" };
  }

  if (
    /(^|\s)(fin dictado|terminar dictado|parar dictado|detener dictado)(\s|$)/.test(
      j,
    )
  ) {
    return { kind: "stop_dictation" };
  }

  if (/(^|\s)(leer bandeja|abrir bandeja|bandeja)(\s|$)/.test(j)) {
    return { kind: "read_inbox" };
  }

  if (
    /(^|\s)(detener voz|apagar microfono|apagar mic|silenciar)(\s|$)/.test(j)
  ) {
    return { kind: "mute_mic" };
  }

  if (/(^|\s)(enviar a|mandar a|enviar)\s/.test(j) || /enviar/.test(j)) {
    const email = extractEmail(input);
    if (email) return { kind: "send_to", email };
  }

  if (/(^|\s)(abrir documento|abrir|cargar documento)/.test(j)) {
    const stripped = j
      .replace(/^(abrir documento|abrir|cargar documento)\s*/, "")
      .trim();
    return { kind: "open_document", query: stripped };
  }

  return { kind: "unknown", raw: input };
}
