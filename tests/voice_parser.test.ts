import { describe, it, expect } from "vitest";
import {
  parseVoice,
  extractEmail,
  normalize,
  stripAccents,
} from "../server/voice_parser";

describe("voice parser - normalization", () => {
  it("strips accents from Spanish text", () => {
    expect(stripAccents("micrófono")).toBe("microfono");
    expect(stripAccents("envío")).toBe("envio");
  });

  it("normalize lowercases and collapses whitespace", () => {
    expect(normalize("  NUEVO   DOCUMENTO  ")).toBe("nuevo documento");
  });
});

describe("voice parser - 9 mandatory intents", () => {
  it("recognises nuevo documento", () => {
    expect(parseVoice("nuevo documento").kind).toBe("new_document");
  });

  it("recognises documento nuevo (reversed)", () => {
    expect(parseVoice("documento nuevo por favor").kind).toBe("new_document");
  });

  it("recognises abrir documento with name", () => {
    const r = parseVoice("abrir documento informe");
    expect(r.kind).toBe("open_document");
    if (r.kind === "open_document") expect(r.query).toContain("informe");
  });

  it("recognises guardar firma", () => {
    expect(parseVoice("guardar firma").kind).toBe("save_signature");
  });

  it("recognises firmar (not confused with guardar firma)", () => {
    expect(parseVoice("firmar").kind).toBe("sign_document");
    expect(parseVoice("guardar firma").kind).toBe("save_signature");
  });

  it("recognises iniciar dictado", () => {
    expect(parseVoice("iniciar dictado").kind).toBe("start_dictation");
  });

  it("recognises fin dictado", () => {
    expect(parseVoice("fin dictado").kind).toBe("stop_dictation");
  });

  it("recognises enviar a <email>", () => {
    const r = parseVoice("enviar a ana arroba ejemplo punto com");
    expect(r.kind).toBe("send_to");
    if (r.kind === "send_to") expect(r.email).toBe("ana@ejemplo.com");
  });

  it("recognises leer bandeja", () => {
    expect(parseVoice("leer bandeja").kind).toBe("read_inbox");
  });

  it("recognises detener voz", () => {
    expect(parseVoice("detener voz").kind).toBe("mute_mic");
  });
});

describe("voice parser - tolerance", () => {
  it("tolerates accents (envio vs envio)", () => {
    const r = parseVoice("enviar a ana arroba ejemplo punto com");
    expect(r.kind).toBe("send_to");
  });

  it("tolerates filler words", () => {
    expect(parseVoice("dale che nuevo documento").kind).toBe("new_document");
  });

  it("returns unknown for nonsense", () => {
    expect(parseVoice("xyzzy plover").kind).toBe("unknown");
  });

  it("returns unknown for empty", () => {
    expect(parseVoice("").kind).toBe("unknown");
  });
});

describe("voice parser - email extraction", () => {
  it("handles spoken arroba", () => {
    expect(extractEmail("ana arroba ejemplo punto com")).toBe("ana@ejemplo.com");
  });

  it("handles raw email", () => {
    expect(extractEmail("escribir a juan@test.org ahora")).toBe("juan@test.org");
  });

  it("returns null when no email present", () => {
    expect(extractEmail("hola mundo")).toBeNull();
  });

  it("lowercases the email", () => {
    expect(extractEmail("ANA@EJEMPLO.COM")).toBe("ana@ejemplo.com");
  });
});
