import express from "express";
import type { Express, Request, Response, NextFunction } from "express";
import * as path from "node:path";
import * as url from "node:url";
import { promises as fs } from "node:fs";
import {
  openVault,
  vaultGet,
  vaultSet,
  vaultDelete,
  vaultList,
  categoryStatus,
  VAULT_KEYS,
  type VaultHandle,
  type VaultKey,
} from "./vault.js";
import {
  emptyDocument,
  saveDocument,
  listDocuments,
  loadDocument,
  deleteDocument,
  type Document,
  type DocBlock,
} from "./documents.js";
import {
  saveSignaturePng,
  readSignaturePngBase64,
  hasSignature,
} from "./signature.js";
import { buildDocxBuffer } from "./docx_builder.js";
import { sendEmail, parseRecipients, MailError } from "./mailer.js";
import { fetchInbox, InboxError } from "./inbox.js";
import { parseVoice } from "./voice_parser.js";

export interface AppOptions {
  vault: VaultHandle;
  staticDir?: string | null;
}

const VALID_KEY = new Set<string>(VAULT_KEYS);

function isVaultKey(name: string): name is VaultKey {
  return VALID_KEY.has(name);
}

function isValidEmail(s: string): boolean {
  return /^[a-zA-Z0-9._+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(s);
}

export function createApp(opts: AppOptions): Express {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, name: "yuemail", version: "0.4.0" });
  });

  app.get("/api/vault/status", async (_req: Request, res: Response) => {
    const status = await categoryStatus(opts.vault);
    const keys = await vaultList(opts.vault);
    res.json({ status, keys });
  });

  app.post("/api/vault/set", async (req: Request, res: Response) => {
    const { name, value } = req.body ?? {};
    if (typeof name !== "string" || typeof value !== "string") {
      return res.status(400).json({ error: "name and value required" });
    }
    if (!isVaultKey(name)) {
      return res.status(400).json({ error: `unknown key: ${name}` });
    }
    await vaultSet(opts.vault, name, value);
    res.json({ ok: true });
  });

  app.post("/api/vault/delete", async (req: Request, res: Response) => {
    const { name } = req.body ?? {};
    if (typeof name !== "string") {
      return res.status(400).json({ error: "name required" });
    }
    const removed = await vaultDelete(opts.vault, name);
    res.json({ ok: true, removed });
  });

  app.get("/api/documents", async (_req: Request, res: Response) => {
    const docs = await listDocuments();
    res.json({
      documents: docs.map((d) => ({
        id: d.id,
        title: d.title,
        updated_at: d.updated_at,
      })),
    });
  });

  app.post("/api/documents", async (req: Request, res: Response) => {
    const incoming = req.body as Partial<Document>;
    const base = emptyDocument();
    const doc: Document = {
      ...base,
      ...incoming,
      id: incoming?.id ?? base.id,
      blocks: Array.isArray(incoming?.blocks) ? (incoming!.blocks as DocBlock[]) : [],
      created_at: incoming?.created_at ?? base.created_at,
      updated_at: base.updated_at,
      title: typeof incoming?.title === "string" ? incoming.title : "Sin titulo",
    };
    const saved = await saveDocument(doc);
    res.json(saved);
  });

  app.get("/api/documents/:id", async (req: Request, res: Response) => {
    const id = req.params["id"];
    if (!id) return res.status(400).json({ error: "id required" });
    const doc = await loadDocument(id);
    if (!doc) return res.status(404).json({ error: "not found" });
    res.json(doc);
  });

  app.delete("/api/documents/:id", async (req: Request, res: Response) => {
    const id = req.params["id"];
    if (!id) return res.status(400).json({ error: "id required" });
    const ok = await deleteDocument(id);
    res.json({ ok });
  });

  app.post("/api/documents/:id/docx", async (req: Request, res: Response) => {
    const id = req.params["id"];
    if (!id) return res.status(400).json({ error: "id required" });
    const doc = await loadDocument(id);
    if (!doc) return res.status(404).json({ error: "not found" });
    const buf = await buildDocxBuffer(doc);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    const safe = (doc.title || "documento").replace(/[^A-Za-z0-9._\-]+/g, "_");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safe || "documento"}.docx"`,
    );
    res.send(buf);
  });

  app.get("/api/signature", async (_req: Request, res: Response) => {
    const has = await hasSignature();
    res.json({ has });
  });

  app.post("/api/signature", async (req: Request, res: Response) => {
    const { png_base64 } = req.body ?? {};
    if (typeof png_base64 !== "string" || !png_base64) {
      return res.status(400).json({ error: "png_base64 required" });
    }
    await saveSignaturePng(png_base64);
    res.json({ ok: true });
  });

  app.get("/api/signature/image", async (_req: Request, res: Response) => {
    const b64 = await readSignaturePngBase64();
    if (!b64) return res.status(404).json({ error: "no signature" });
    res.json({ png_base64: b64 });
  });

  app.post("/api/email/send", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { to, subject, body, attachDoc, doc } = req.body ?? {};
      const recipients = parseRecipients(typeof to === "string" ? to : "");
      if (recipients.length === 0) {
        return res
          .status(400)
          .json({ error: "no_recipients", message: "Falta el destinatario." });
      }
      const result = await sendEmail(opts.vault, {
        to: recipients,
        subject: typeof subject === "string" ? subject : "",
        body: typeof body === "string" ? body : "",
        attachDoc: attachDoc !== false,
        doc: (doc ?? null) as Document | null,
      });
      res.json({ ok: true, ...result });
    } catch (err) {
      if (err instanceof MailError) {
        return res.status(400).json({ error: err.code, message: err.message });
      }
      next(err);
    }
  });

  app.get("/api/inbox", async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const list = await fetchInbox(opts.vault, 20);
      res.json({ envelopes: list });
    } catch (err) {
      if (err instanceof InboxError) {
        return res.status(400).json({ error: err.code, message: err.message });
      }
      next(err);
    }
  });

  app.post("/api/voice/parse", (req: Request, res: Response) => {
    const { utterance } = req.body ?? {};
    if (typeof utterance !== "string") {
      return res.status(400).json({ error: "utterance required" });
    }
    const intent = parseVoice(utterance);
    res.json({ intent });
  });

  if (opts.staticDir !== null) {
    const staticDir =
      opts.staticDir ??
      path.resolve(
        path.dirname(url.fileURLToPath(import.meta.url)),
        "..",
        "dist",
      );
    app.use(express.static(staticDir));
    app.get("/", async (_req: Request, res: Response) => {
      const idx = path.join(staticDir, "index.html");
      try {
        const html = await fs.readFile(idx, "utf8");
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.send(html);
      } catch {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.send(
          "<!doctype html><meta charset=utf-8><title>Yuemail</title><h1>Yuemail</h1><p>UI no construida. Ejecuta npm run build.</p>",
        );
      }
    });
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res
      .status(500)
      .json({ error: "internal", message: err.message ?? "error interno" });
  });

  return app;
}

export async function bootstrap(opts?: { staticDir?: string | null }): Promise<{
  app: Express;
  vault: VaultHandle;
}> {
  const vault = await openVault();
  const app = createApp({
    vault,
    staticDir: opts?.staticDir ?? undefined,
  });
  return { app, vault };
}
