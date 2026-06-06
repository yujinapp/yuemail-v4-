import { promises as fs } from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { randomUUID } from "node:crypto";

export interface ParagraphBlock {
  kind: "paragraph";
  text: string;
}

export interface SignatureBlock {
  kind: "signature_image";
  png_base64: string;
}

export type DocBlock = ParagraphBlock | SignatureBlock;

export interface Document {
  id: string;
  title: string;
  blocks: DocBlock[];
  created_at: string;
  updated_at: string;
}

export function docsDir(home?: string): string {
  return path.join(home ?? path.join(os.homedir(), ".yuemail"), "documents");
}

export function emptyDocument(title = "Sin titulo"): Document {
  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    title,
    blocks: [],
    created_at: now,
    updated_at: now,
  };
}

export async function saveDocument(
  doc: Document,
  home?: string,
): Promise<Document> {
  const dir = docsDir(home);
  await fs.mkdir(dir, { recursive: true });
  const updated: Document = { ...doc, updated_at: new Date().toISOString() };
  const file = path.join(dir, `${doc.id}.json`);
  await fs.writeFile(file, JSON.stringify(updated, null, 2), "utf8");
  return updated;
}

export async function loadDocument(
  id: string,
  home?: string,
): Promise<Document | null> {
  const file = path.join(docsDir(home), `${id}.json`);
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as Document;
  } catch {
    return null;
  }
}

export async function listDocuments(home?: string): Promise<Document[]> {
  const dir = docsDir(home);
  try {
    const files = await fs.readdir(dir);
    const docs: Document[] = [];
    for (const f of files) {
      if (!f.endsWith(".json")) continue;
      try {
        const raw = await fs.readFile(path.join(dir, f), "utf8");
        docs.push(JSON.parse(raw) as Document);
      } catch {
        /* skip bad files */
      }
    }
    docs.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    return docs;
  } catch {
    return [];
  }
}

export async function deleteDocument(
  id: string,
  home?: string,
): Promise<boolean> {
  const file = path.join(docsDir(home), `${id}.json`);
  try {
    await fs.unlink(file);
    return true;
  } catch {
    return false;
  }
}

export function findDocumentByName(docs: Document[], q: string): Document | null {
  if (docs.length === 0) return null;
  const needle = q.trim().toLowerCase();
  if (!needle) return docs[0] ?? null;
  for (const d of docs) {
    if (d.title.toLowerCase().includes(needle)) return d;
  }
  return docs[0] ?? null;
}
