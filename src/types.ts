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

export interface InboxEnvelope {
  uid: number;
  from: string;
  subject: string;
  date: string;
}

export type VoiceIntent =
  | { kind: "new_document" }
  | { kind: "open_document"; query: string }
  | { kind: "save_signature" }
  | { kind: "sign_document" }
  | { kind: "start_dictation" }
  | { kind: "stop_dictation" }
  | { kind: "send_to"; email: string }
  | { kind: "read_inbox" }
  | { kind: "mute_mic" }
  | { kind: "unknown"; raw: string };
