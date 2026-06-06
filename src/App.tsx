import React from "react";
import { Toolbar } from "./components/Toolbar";
import { Editor } from "./components/Editor";
import { SignaturePad } from "./components/SignaturePad";
import { SendDialog } from "./components/SendDialog";
import { OpenDialog } from "./components/OpenDialog";
import { Inbox } from "./components/Inbox";
import type { Document, DocBlock, InboxEnvelope, VoiceIntent } from "./types";
import { announce } from "./a11y";
import {
  saveDocument,
  loadDocument,
  listDocuments,
  getSignaturePng,
  hasSignature,
  saveSignature,
  sendEmail,
  readInbox,
  parseUtterance,
} from "./api";
import { createRecognizer, isSupported } from "./voice/recognition";
import { parseVoice } from "./voice/parser";

function emptyDoc(): Document {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "Sin titulo",
    blocks: [],
    created_at: now,
    updated_at: now,
  };
}

type Toast = { text: string; kind: "info" | "error" | "success" } | null;

export function App(): JSX.Element {
  const [doc, setDoc] = React.useState<Document>(emptyDoc);
  const [sigOpen, setSigOpen] = React.useState(false);
  const [sendOpen, setSendOpen] = React.useState(false);
  const [openOpen, setOpenOpen] = React.useState(false);
  const [inboxOpen, setInboxOpen] = React.useState(false);
  const [envelopes, setEnvelopes] = React.useState<InboxEnvelope[]>([]);
  const [inboxErr, setInboxErr] = React.useState("");
  const [inboxLoading, setInboxLoading] = React.useState(false);
  const [toast, setToast] = React.useState<Toast>(null);
  const [micOn, setMicOn] = React.useState(false);
  const [dictating, setDictating] = React.useState(false);
  const [prefillTo, setPrefillTo] = React.useState("");
  const micSupported = isSupported();
  const recRef = React.useRef<ReturnType<typeof createRecognizer> | null>(null);
  const dictatingRef = React.useRef(false);
  const docRef = React.useRef(doc);

  React.useEffect(() => {
    docRef.current = doc;
  }, [doc]);

  function showToast(text: string, kind: "info" | "error" | "success" = "info"): void {
    setToast({ text, kind });
    if (kind === "error") announce(text, "assertive");
    else announce(text, "polite");
    setTimeout(() => setToast(null), 4000);
  }

  function newDocument(): void {
    setDoc(emptyDoc());
    showToast("Documento nuevo", "info");
  }

  async function openMostRecentOrPick(query: string): Promise<void> {
    if (query) {
      const list = await listDocuments();
      const needle = query.toLowerCase();
      const hit = list.find((d) => d.title.toLowerCase().includes(needle));
      if (hit) {
        const d = await loadDocument(hit.id);
        setDoc(d);
        showToast(`Abierto: ${d.title}`, "info");
        return;
      }
    }
    setOpenOpen(true);
  }

  async function onPickDoc(id: string): Promise<void> {
    try {
      const d = await loadDocument(id);
      setDoc(d);
      setOpenOpen(false);
      showToast(`Abierto: ${d.title}`, "info");
    } catch (e) {
      showToast(String(e), "error");
    }
  }

  async function persistDoc(): Promise<void> {
    try {
      const saved = await saveDocument(docRef.current);
      setDoc(saved);
    } catch {
      /* ignore - save is best-effort */
    }
  }

  async function onSign(): Promise<void> {
    try {
      const has = await hasSignature();
      if (!has) {
        showToast("No hay firma guardada. Abriendo pad.", "info");
        setSigOpen(true);
        return;
      }
      const b64 = await getSignaturePng();
      if (!b64) {
        setSigOpen(true);
        return;
      }
      const sig: DocBlock = { kind: "signature_image", png_base64: b64 };
      const next: Document = {
        ...docRef.current,
        blocks: [...docRef.current.blocks, sig],
      };
      setDoc(next);
      docRef.current = next;
      await persistDoc();
      showToast("Firma insertada", "success");
    } catch (e) {
      showToast(String(e), "error");
    }
  }

  async function onSaveSig(b64: string): Promise<void> {
    try {
      await saveSignature(b64);
      setSigOpen(false);
      showToast("Firma guardada", "success");
    } catch (e) {
      showToast(String(e), "error");
    }
  }

  async function onSendEmail(p: {
    to: string;
    subject: string;
    body: string;
    attachDoc: boolean;
  }): Promise<void> {
    try {
      await sendEmail({ ...p, doc: docRef.current });
      setSendOpen(false);
      showToast("Correo enviado", "success");
    } catch (e) {
      showToast(String(e), "error");
    }
  }

  async function loadInbox(): Promise<void> {
    setInboxLoading(true);
    setInboxErr("");
    try {
      const env = await readInbox();
      setEnvelopes(env);
    } catch (e) {
      setInboxErr(String(e));
    } finally {
      setInboxLoading(false);
    }
  }

  function appendDictation(text: string): void {
    const blocks = docRef.current.blocks.slice();
    const last = blocks[blocks.length - 1];
    if (last && last.kind === "paragraph") {
      blocks[blocks.length - 1] = {
        kind: "paragraph",
        text: (last.text ? last.text + " " : "") + text,
      };
    } else {
      blocks.push({ kind: "paragraph", text });
    }
    const next: Document = { ...docRef.current, blocks };
    setDoc(next);
    docRef.current = next;
  }

  function dispatchIntent(intent: VoiceIntent): void {
    switch (intent.kind) {
      case "new_document":
        newDocument();
        break;
      case "open_document":
        void openMostRecentOrPick(intent.query);
        break;
      case "save_signature":
        setSigOpen(true);
        break;
      case "sign_document":
        void onSign();
        break;
      case "start_dictation":
        setDictating(true);
        dictatingRef.current = true;
        announce("Dictado iniciado");
        break;
      case "stop_dictation":
        setDictating(false);
        dictatingRef.current = false;
        announce("Dictado detenido");
        break;
      case "send_to":
        setPrefillTo(intent.email);
        setSendOpen(true);
        break;
      case "read_inbox":
        setInboxOpen(true);
        void loadInbox();
        break;
      case "mute_mic":
        toggleMic(false);
        break;
      case "unknown":
        break;
    }
  }

  function toggleMic(turnOn?: boolean): void {
    const next = typeof turnOn === "boolean" ? turnOn : !micOn;
    if (next) {
      if (!micSupported) {
        showToast("Tu navegador no soporta voz", "error");
        return;
      }
      if (!recRef.current) {
        recRef.current = createRecognizer((r) => {
          if (!r.isFinal) return;
          const text = r.transcript.trim();
          if (!text) return;
          const intent = parseVoice(text);
          if (intent.kind !== "unknown") {
            dispatchIntent(intent);
            return;
          }
          if (dictatingRef.current) {
            appendDictation(text);
          }
        });
      }
      recRef.current?.start();
      setMicOn(true);
      announce("Microfono encendido");
    } else {
      recRef.current?.stop();
      setMicOn(false);
      setDictating(false);
      dictatingRef.current = false;
      announce("Microfono apagado");
    }
  }

  async function onTextCommand(text: string): Promise<void> {
    const intent = await parseUtterance(text);
    dispatchIntent(intent);
  }
  void onTextCommand;

  return (
    <div
      className="app-shell"
      data-nac-id="yuemail.app.root"
      data-nac-role="application"
    >
      <header
        className="topbar"
        data-nac-id="yuemail.topbar.root"
        data-nac-role="banner"
      >
        <h1>Yuemail</h1>
        <span className="voice-state" aria-live="off">
          {micOn ? (dictating ? "Dictando..." : "Escuchando comandos") : "Microfono apagado"}
        </span>
      </header>
      <Toolbar
        onNew={newDocument}
        onOpen={() => setOpenOpen(true)}
        onSaveSignature={() => setSigOpen(true)}
        onSign={onSign}
        onSend={() => {
          setPrefillTo("");
          setSendOpen(true);
        }}
        onInbox={() => {
          setInboxOpen(true);
          void loadInbox();
        }}
        micOn={micOn}
        onToggleMic={() => toggleMic()}
        micSupported={micSupported}
      />
      <Editor doc={doc} setDoc={setDoc} />
      <SignaturePad
        open={sigOpen}
        onClose={() => setSigOpen(false)}
        onSave={onSaveSig}
      />
      <SendDialog
        open={sendOpen}
        initialTo={prefillTo}
        initialSubject={doc.title || "Documento"}
        onClose={() => setSendOpen(false)}
        onSend={onSendEmail}
      />
      <OpenDialog
        open={openOpen}
        onClose={() => setOpenOpen(false)}
        onPick={onPickDoc}
      />
      <Inbox
        open={inboxOpen}
        envelopes={envelopes}
        error={inboxErr}
        loading={inboxLoading}
        onClose={() => setInboxOpen(false)}
        onRefresh={loadInbox}
      />
      {toast && (
        <div className={`toast ${toast.kind}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
