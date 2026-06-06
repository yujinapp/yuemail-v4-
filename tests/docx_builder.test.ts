import { describe, it, expect } from "vitest";
import { buildDocxBuffer, looksLikeDocx } from "../server/docx_builder";
import type { Document } from "../server/documents";

function docOf(title: string, blocks: Document["blocks"]): Document {
  const now = new Date().toISOString();
  return {
    id: "test-id",
    title,
    blocks,
    created_at: now,
    updated_at: now,
  };
}

describe("docx builder - magic bytes", () => {
  it("buffer starts with PK (ZIP magic)", async () => {
    const buf = await buildDocxBuffer(docOf("hola", [
      { kind: "paragraph", text: "primer parrafo" },
    ]));
    expect(buf.length).toBeGreaterThan(100);
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
  });

  it("looksLikeDocx detects valid buffer", async () => {
    const buf = await buildDocxBuffer(docOf("ok", []));
    expect(looksLikeDocx(buf)).toBe(true);
  });

  it("looksLikeDocx rejects non-zip buffer", () => {
    expect(looksLikeDocx(Buffer.from("hi"))).toBe(false);
    expect(looksLikeDocx(Buffer.alloc(0))).toBe(false);
  });
});

describe("docx builder - content paths", () => {
  it("renders an empty document without throwing", async () => {
    const buf = await buildDocxBuffer(docOf("vacio", []));
    expect(buf[0]).toBe(0x50);
  });

  it("renders multi-paragraph document", async () => {
    const buf = await buildDocxBuffer(
      docOf("multi", [
        { kind: "paragraph", text: "uno" },
        { kind: "paragraph", text: "dos\ntres" },
      ]),
    );
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
  });

  it("handles signature image block gracefully", async () => {
    const PNG_1x1 = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
      0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
      0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
      0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
    ]).toString("base64");
    const buf = await buildDocxBuffer(
      docOf("con firma", [
        { kind: "paragraph", text: "saludos" },
        { kind: "signature_image", png_base64: PNG_1x1 },
      ]),
    );
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
  });
});
