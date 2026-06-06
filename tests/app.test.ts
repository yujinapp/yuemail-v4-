import { describe, it, expect, beforeEach } from "vitest";
import express from "express";
import { createApp } from "../server/app";
import { openVault, defaultPaths } from "../server/vault";
import { promises as fs } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { randomBytes } from "node:crypto";
import http from "node:http";

async function fresh() {
  const dir = path.join(os.tmpdir(), "yuemail-app-" + randomBytes(6).toString("hex"));
  await fs.mkdir(dir, { recursive: true });
  return defaultPaths(dir);
}

async function listen(app: express.Express): Promise<{ port: number; close: () => Promise<void> }> {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((r) => server.once("listening", () => r()));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("no address");
  return {
    port: addr.port,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}

function req(
  port: number,
  method: string,
  url: string,
  body?: unknown,
): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : null;
    const r = http.request(
      {
        host: "127.0.0.1",
        port,
        method,
        path: url,
        headers: payload
          ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let data: unknown = text;
          try {
            data = JSON.parse(text);
          } catch {
            /* keep raw */
          }
          resolve({ status: res.statusCode ?? 0, data });
        });
      },
    );
    r.on("error", reject);
    if (payload) r.write(payload);
    r.end();
  });
}

describe("HTTP API", () => {
  it("GET /api/health returns ok", async () => {
    const paths = await fresh();
    const vault = await openVault(paths, "p");
    const app = createApp({ vault, staticDir: null });
    const { port, close } = await listen(app);
    const r = await req(port, "GET", "/api/health");
    expect(r.status).toBe(200);
    expect(r.data.ok).toBe(true);
    expect(r.data.name).toBe("yuemail");
    await close();
  });

  it("POST /api/email/send rejects with no_recipients meaning when SMTP missing", async () => {
    const paths = await fresh();
    const vault = await openVault(paths, "p");
    const app = createApp({ vault, staticDir: null });
    const { port, close } = await listen(app);
    const r = await req(port, "POST", "/api/email/send", {
      to: "",
      subject: "x",
      body: "y",
      attachDoc: false,
      doc: null,
    });
    expect(r.status).toBe(400);
    expect(r.data.error).toBe("no_recipients");
    expect(r.data.message).toBeTypeOf("string");
    await close();
  });

  it("POST /api/email/send rejects with smtp_not_configured when recipients present but creds missing", async () => {
    const paths = await fresh();
    const vault = await openVault(paths, "p");
    const app = createApp({ vault, staticDir: null });
    const { port, close } = await listen(app);
    const r = await req(port, "POST", "/api/email/send", {
      to: "a@x.com",
      subject: "x",
      body: "y",
      attachDoc: false,
      doc: null,
    });
    expect(r.status).toBe(400);
    expect(r.data.error).toBe("smtp_not_configured");
    expect(r.data.message.length).toBeGreaterThan(5);
    await close();
  });

  it("POST /api/vault/set rejects unknown key", async () => {
    const paths = await fresh();
    const vault = await openVault(paths, "p");
    const app = createApp({ vault, staticDir: null });
    const { port, close } = await listen(app);
    const r = await req(port, "POST", "/api/vault/set", {
      name: "nope",
      value: "x",
    });
    expect(r.status).toBe(400);
    expect(r.data.error).toContain("unknown key");
    await close();
  });

  it("POST /api/vault/set accepts known key, GET /api/vault/status lists names", async () => {
    const paths = await fresh();
    const vault = await openVault(paths, "p");
    const app = createApp({ vault, staticDir: null });
    const { port, close } = await listen(app);
    const set = await req(port, "POST", "/api/vault/set", {
      name: "smtp.host",
      value: "smtp.x",
    });
    expect(set.status).toBe(200);
    const status = await req(port, "GET", "/api/vault/status");
    expect(status.data.keys).toContain("smtp.host");
    await close();
  });

  it("POST /api/voice/parse returns intent", async () => {
    const paths = await fresh();
    const vault = await openVault(paths, "p");
    const app = createApp({ vault, staticDir: null });
    const { port, close } = await listen(app);
    const r = await req(port, "POST", "/api/voice/parse", {
      utterance: "nuevo documento",
    });
    expect(r.data.intent.kind).toBe("new_document");
    await close();
  });
});
