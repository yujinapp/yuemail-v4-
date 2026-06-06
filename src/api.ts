import type { Document, InboxEnvelope, VoiceIntent } from "./types";

async function j<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
    };
    const msg = body.message ?? body.error ?? `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export async function saveDocument(doc: Document): Promise<Document> {
  return j<Document>(
    await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(doc),
    }),
  );
}

export async function listDocuments(): Promise<
  Array<{ id: string; title: string; updated_at: string }>
> {
  const r = await j<{
    documents: Array<{ id: string; title: string; updated_at: string }>;
  }>(await fetch("/api/documents"));
  return r.documents;
}

export async function loadDocument(id: string): Promise<Document> {
  return j<Document>(await fetch(`/api/documents/${encodeURIComponent(id)}`));
}

export async function downloadDocx(doc: Document): Promise<Blob> {
  const saved = await saveDocument(doc);
  const res = await fetch(
    `/api/documents/${encodeURIComponent(saved.id)}/docx`,
    { method: "POST" },
  );
  if (!res.ok) throw new Error("docx build failed");
  return await res.blob();
}

export async function saveSignature(png_base64: string): Promise<void> {
  await j<{ ok: boolean }>(
    await fetch("/api/signature", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ png_base64 }),
    }),
  );
}

export async function getSignaturePng(): Promise<string | null> {
  const r = await fetch("/api/signature/image");
  if (r.status === 404) return null;
  const data = (await r.json()) as { png_base64: string };
  return data.png_base64;
}

export async function hasSignature(): Promise<boolean> {
  const r = await j<{ has: boolean }>(await fetch("/api/signature"));
  return r.has;
}

export async function sendEmail(payload: {
  to: string;
  subject: string;
  body: string;
  attachDoc: boolean;
  doc: Document | null;
}): Promise<{ ok: boolean; messageId: string }> {
  return j<{ ok: boolean; messageId: string }>(
    await fetch("/api/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  );
}

export async function readInbox(): Promise<InboxEnvelope[]> {
  const r = await j<{ envelopes: InboxEnvelope[] }>(await fetch("/api/inbox"));
  return r.envelopes;
}

export async function parseUtterance(utterance: string): Promise<VoiceIntent> {
  const r = await j<{ intent: VoiceIntent }>(
    await fetch("/api/voice/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ utterance }),
    }),
  );
  return r.intent;
}

export async function vaultStatus(): Promise<{
  status: { imap: boolean; smtp: boolean; identity: boolean };
  keys: string[];
}> {
  return j<{
    status: { imap: boolean; smtp: boolean; identity: boolean };
    keys: string[];
  }>(await fetch("/api/vault/status"));
}
