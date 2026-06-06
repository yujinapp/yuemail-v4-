import { ImapFlow } from "imapflow";
import { readImapCreds, type VaultHandle } from "./vault.js";

export interface InboxEnvelope {
  uid: number;
  from: string;
  subject: string;
  date: string;
}

export class InboxError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "InboxError";
  }
}

export async function fetchInbox(
  vault: VaultHandle,
  limit = 20,
): Promise<InboxEnvelope[]> {
  const creds = await readImapCreds(vault);
  if (!creds) {
    throw new InboxError(
      "imap_not_configured",
      "Configura IMAP en el vault antes de leer la bandeja.",
    );
  }

  const client = new ImapFlow({
    host: creds.host,
    port: creds.port,
    secure: creds.secure,
    auth: { user: creds.user, pass: creds.pass },
    logger: false,
  });

  const out: InboxEnvelope[] = [];
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    try {
      const status = await client.status("INBOX", { messages: true });
      const total = Number(status.messages ?? 0);
      if (total === 0) return out;
      const start = Math.max(1, total - limit + 1);
      const range = `${start}:${total}`;
      const fetched = client.fetch(range, { envelope: true, uid: true });
      for await (const msg of fetched) {
        const env = msg.envelope;
        if (!env) continue;
        const fromArr = env.from ?? [];
        const fromAddr =
          fromArr.length > 0
            ? `${fromArr[0]?.name ?? ""} <${fromArr[0]?.address ?? ""}>`.trim()
            : "(desconocido)";
        out.push({
          uid: msg.uid,
          from: fromAddr,
          subject: env.subject ?? "(sin asunto)",
          date: env.date ? env.date.toISOString() : "",
        });
      }
    } finally {
      lock.release();
    }
  } finally {
    try {
      await client.logout();
    } catch {
      /* ignore */
    }
  }
  out.reverse();
  return out;
}
