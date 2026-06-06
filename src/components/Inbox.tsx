import React from "react";
import type { InboxEnvelope } from "../types";

interface Props {
  open: boolean;
  envelopes: InboxEnvelope[];
  error: string;
  loading: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

export function Inbox(props: Props): JSX.Element | null {
  if (!props.open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Bandeja de entrada">
      <div className="modal" data-nac-id="yuemail.inbox.modal" data-nac-role="dialog">
        <h2>Bandeja de entrada</h2>
        {props.error && (
          <p style={{ color: "var(--accent-rose)" }}>{props.error}</p>
        )}
        {props.loading && <p>Cargando...</p>}
        {!props.loading && !props.error && props.envelopes.length === 0 && (
          <p>(sin correos)</p>
        )}
        <div className="inbox-list">
          {props.envelopes.map((e) => (
            <div
              key={e.uid}
              className="env"
              data-nac-id={`yuemail.inbox.env.${e.uid}`}
              data-nac-role="list_item"
            >
              <div className="from">{e.from}</div>
              <div>{e.subject}</div>
              <div style={{ color: "var(--fg-muted)", fontSize: 12 }}>
                {e.date ? new Date(e.date).toLocaleString("es-AR") : ""}
              </div>
            </div>
          ))}
        </div>
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
          <button
            type="button"
            className="btn"
            onClick={props.onRefresh}
            data-nac-id="yuemail.inbox.refresh"
            data-nac-role="button"
            data-nac-action="refresh_inbox"
          >
            Refrescar
          </button>
          <button
            type="button"
            className="btn"
            onClick={props.onClose}
            data-nac-id="yuemail.inbox.close"
            data-nac-role="button"
            data-nac-action="cancel"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
