import { describe, it, expect } from "vitest";
import { promises as fs } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { randomBytes } from "node:crypto";
import {
  saveSignaturePng,
  readSignaturePngBase64,
  hasSignature,
  signaturePath,
} from "../server/signature";

async function fresh(): Promise<string> {
  const dir = path.join(os.tmpdir(), "yuemail-sig-" + randomBytes(6).toString("hex"));
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

const PNG_1x1_B64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";

describe("signature storage", () => {
  it("saveSignaturePng writes a PNG file", async () => {
    const home = await fresh();
    const file = await saveSignaturePng(PNG_1x1_B64, home);
    const buf = await fs.readFile(file);
    expect(buf[0]).toBe(0x89);
    expect(buf[1]).toBe(0x50);
  });

  it("readSignaturePngBase64 returns base64 when present", async () => {
    const home = await fresh();
    await saveSignaturePng(PNG_1x1_B64, home);
    const back = await readSignaturePngBase64(home);
    expect(back).toBeTypeOf("string");
    expect((back ?? "").length).toBeGreaterThan(10);
  });

  it("hasSignature returns false initially and true after save", async () => {
    const home = await fresh();
    expect(await hasSignature(home)).toBe(false);
    await saveSignaturePng(PNG_1x1_B64, home);
    expect(await hasSignature(home)).toBe(true);
  });

  it("signaturePath ends in default.png", async () => {
    const home = await fresh();
    expect(signaturePath(home).endsWith("default.png")).toBe(true);
  });
});
