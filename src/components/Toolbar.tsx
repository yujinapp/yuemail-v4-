import React from "react";

interface ToolbarProps {
  onNew: () => void;
  onOpen: () => void;
  onSaveSignature: () => void;
  onSign: () => void;
  onSend: () => void;
  onInbox: () => void;
  micOn: boolean;
  onToggleMic: () => void;
  micSupported: boolean;
}

export function Toolbar(props: ToolbarProps): JSX.Element {
  return (
    <div
      className="toolbar"
      role="toolbar"
      aria-label="Acciones principales"
      data-nac-id="yuemail.toolbar.root"
      data-nac-role="toolbar"
    >
      <button
        type="button"
        className="btn primary"
        onClick={props.onNew}
        data-nac-id="yuemail.toolbar.new_document"
        data-nac-role="button"
        data-nac-action="new_document"
      >
        Nuevo documento
      </button>
      <button
        type="button"
        className="btn"
        onClick={props.onOpen}
        data-nac-id="yuemail.toolbar.open_document"
        data-nac-role="button"
        data-nac-action="open_document"
      >
        Abrir documento
      </button>
      <button
        type="button"
        className="btn"
        onClick={props.onSaveSignature}
        data-nac-id="yuemail.toolbar.save_signature"
        data-nac-role="button"
        data-nac-action="save_signature"
      >
        Guardar firma
      </button>
      <button
        type="button"
        className="btn accent"
        onClick={props.onSign}
        data-nac-id="yuemail.toolbar.sign_document"
        data-nac-role="button"
        data-nac-action="sign_document"
      >
        Firmar
      </button>
      <span style={{ flex: 1 }} aria-hidden="true" />
      <button
        type="button"
        className="btn"
        onClick={props.onInbox}
        data-nac-id="yuemail.toolbar.read_inbox"
        data-nac-role="button"
        data-nac-action="read_inbox"
      >
        Bandeja
      </button>
      <button
        type="button"
        className="btn"
        onClick={props.onSend}
        data-nac-id="yuemail.toolbar.send"
        data-nac-role="button"
        data-nac-action="send_email"
      >
        Enviar
      </button>
      <button
        type="button"
        className={"btn mic" + (props.micOn ? " on" : "")}
        onClick={props.onToggleMic}
        aria-pressed={props.micOn}
        disabled={!props.micSupported}
        data-nac-id="yuemail.toolbar.mic"
        data-nac-role="button"
        data-nac-action="toggle_microphone"
        data-nac-state={props.micOn ? "on" : "off"}
      >
        {props.micOn ? "Mic encendido" : "Encender mic"}
      </button>
    </div>
  );
}
