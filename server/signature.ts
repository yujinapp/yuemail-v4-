import { promises as fs } from "node:fs";
import * as path from "node:path";
import * as os from "node:os";

export function signaturePath(home?: string): string {
  return path.join(
    home ?? path.join(os.homedir(), ".yuemail"),
    "signatures",
    "default.png",
  );
}

export async function saveSignaturePng(
  png_base64: string,
  home?: string,
): Promise<string> {
  const file = signaturePath(home);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const clean = png_base64.replace(/^data:image\/png;base64,/, "");
  const buf = Buffer.from(clean, "base64");
  await fs.writeFile(file, buf);
  return file;
}

export async function readSignaturePngBase64(
  home?: string,
): Promise<string | null> {
  const file = signaturePath(home);
  try {
    const buf = await fs.readFile(file);
    return buf.toString("base64");
  } catch {
    return null;
  }
}

export async function hasSignature(home?: string): Promise<boolean> {
  try {
    await fs.stat(signaturePath(home));
    return true;
  } catch {
    return false;
  }
}
