import { describe, it, expect } from "vitest";
import { parseRecipients, MailError, sendEmail } from "../server/mailer";
import { openVault, defaultPaths } from "../server/vault";
import { promises as fs } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { randomBytes } from "node:crypto";

async function fresh() {
  const dir = path.join(os.tmpdir(), "yuemail-mailer-" + randomBytes(6).toString("hex"));
  await fs.mkdir(dir, { recursive: true });
  return defaultPaths(dir);
}

describe("mailer - parseRecipients", () => {
  it("splits by comma and trims", () => {
    expect(parseRecipients("a@x.com, b@x.com")).toEqual(["a@x.com", "b@x.com"]);
  });

  it("filters invalid entries", () => {
    expect(parseRecipients("ok@x.com, garbage, no-at-here")).toEqual([
      "ok@x.com",
    ]);
  });

  it("lowercases addresses", () => {
    expect(parseRecipients("HELLO@World.com")).toEqual(["hello@world.com"]);
  });

  it("returns empty for empty input", () => {
    expect(parseRecipients("")).toEqual([]);
  });
});

describe("mailer - error when SMTP not configured", () => {
  it("throws MailError code=smtp_not_configured", async () => {
    const paths = await fresh();
    const handle = await openVault(paths, "p");
    await expect(
      sendEmail(handle, {
        to: ["a@x.com"],
        subject: "s",
        body: "b",
        attachDoc: false,
        doc: null,
      }),
    ).rejects.toMatchObject({ code: "smtp_not_configured" });
  });

  it("throws MailError code=no_recipients when to[] empty (after smtp configured)", async () => {
    const paths = await fresh();
    const handle = await openVault(paths, "p");
    // configure smtp creds (won't actually connect because no_recipients fires first)
    const { vaultSet } = await import("../server/vault");
    await vaultSet(handle, "smtp.host", "smtp.test");
    await vaultSet(handle, "smtp.port", "465");
    await vaultSet(handle, "smtp.user", "u");
    await vaultSet(handle, "smtp.pass", "p");
    await expect(
      sendEmail(handle, {
        to: [],
        subject: "s",
        body: "b",
        attachDoc: false,
        doc: null,
      }),
    ).rejects.toMatchObject({ code: "no_recipients" });
  });

  it("MailError has code and message", () => {
    const e = new MailError("x", "y");
    expect(e.code).toBe("x");
    expect(e.message).toBe("y");
    expect(e.name).toBe("MailError");
  });
});
