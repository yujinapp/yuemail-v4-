import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { readSmtpCreds, type VaultHandle } from "./vault.js";
import { buildDocxBuffer } from "./docx_builder.js";
import type { Document } from "./documents.js";

export interface SendPayload {
  to: string[];
  subject: string;
  body: string;
  attachDoc: boolean;
  doc: Document | null;
}

export class MailError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "MailError";
  }
}

export function parseRecipients(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;\s]+/)
    .map((r) => r.trim().toLowerCase())
    .filter((r) => /^[a-z0-9._+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(r));
}

export function buildTransport(opts: {
  host: string;
  port: number;
  user: string;
  pass: string;
  secure: boolean;
}): Transporter {
  return nodemailer.createTransport({
    host: opts.host,
    port: opts.port,
    secure: opts.secure || opts.port === 465,
    auth: { user: opts.user, pass: opts.pass },
  });
}

export async function sendEmail(
  vault: VaultHandle,
  payload: SendPayload,
): Promise<{ messageId: string; accepted: string[]; rejected: string[] }> {
  const creds = await readSmtpCreds(vault);
  if (!creds) {
    throw new MailError(
      "smtp_not_configured",
      "Configura SMTP en el vault antes de enviar.",
    );
  }
  if (payload.to.length === 0) {
    throw new MailError("no_recipients", "Falta el destinatario.");
  }

  const transport = buildTransport(creds);
  const attachments: Array<{ filename: string; content: Buffer }> = [];
  if (payload.attachDoc && payload.doc) {
    const buf = await buildDocxBuffer(payload.doc);
    const safe = (payload.doc.title || "documento")
      .replace(/[^A-Za-z0-9._\-]+/g, "_")
      .slice(0, 60);
    attachments.push({ filename: `${safe || "documento"}.docx`, content: buf });
  }

  const from = creds.fromName
    ? `"${creds.fromName}" <${creds.from}>`
    : creds.from;
  const info = await transport.sendMail({
    from,
    to: payload.to.join(", "),
    subject: payload.subject || "(sin asunto)",
    text: payload.body || "",
    attachments,
  });
  return {
    messageId: info.messageId ?? "",
    accepted: (info.accepted as string[]) ?? [],
    rejected: (info.rejected as string[]) ?? [],
  };
}
