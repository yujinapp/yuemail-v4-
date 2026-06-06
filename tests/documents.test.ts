import { describe, it, expect } from "vitest";
import { promises as fs } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { randomBytes } from "node:crypto";
import {
  emptyDocument,
  saveDocument,
  loadDocument,
  listDocuments,
  deleteDocument,
  findDocumentByName,
} from "../server/documents";

async function fresh(): Promise<string> {
  const dir = path.join(os.tmpdir(), "yuemail-docs-" + randomBytes(6).toString("hex"));
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

describe("documents module", () => {
  it("emptyDocument has a UUID id and ISO timestamps", () => {
    const d = emptyDocument();
    expect(d.id).toMatch(/[0-9a-f-]{36}/i);
    expect(d.created_at).toMatch(/T/);
  });

  it("save then load returns the same blocks", async () => {
    const home = await fresh();
    const d = emptyDocument("titulo de prueba");
    d.blocks.push({ kind: "paragraph", text: "uno" });
    const saved = await saveDocument(d, home);
    const back = await loadDocument(saved.id, home);
    expect(back?.title).toBe("titulo de prueba");
    expect(back?.blocks).toEqual(d.blocks);
  });

  it("listDocuments returns newest first", async () => {
    const home = await fresh();
    const a = await saveDocument(emptyDocument("A"), home);
    await new Promise((r) => setTimeout(r, 10));
    const b = await saveDocument(emptyDocument("B"), home);
    const list = await listDocuments(home);
    expect(list[0]?.id).toBe(b.id);
    expect(list[1]?.id).toBe(a.id);
  });

  it("deleteDocument removes the file", async () => {
    const home = await fresh();
    const d = await saveDocument(emptyDocument("kill me"), home);
    expect(await deleteDocument(d.id, home)).toBe(true);
    expect(await loadDocument(d.id, home)).toBeNull();
  });

  it("findDocumentByName matches by substring", () => {
    const list = [
      { ...emptyDocument("Informe trimestral") },
      { ...emptyDocument("Carta a Ana") },
    ];
    const hit = findDocumentByName(list, "carta");
    expect(hit?.title).toBe("Carta a Ana");
  });

  it("findDocumentByName falls back to first when empty query", () => {
    const list = [
      { ...emptyDocument("primero") },
      { ...emptyDocument("segundo") },
    ];
    expect(findDocumentByName(list, "")?.title).toBe("primero");
  });

  it("findDocumentByName returns null on empty list", () => {
    expect(findDocumentByName([], "x")).toBeNull();
  });
});
