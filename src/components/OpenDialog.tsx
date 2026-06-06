import React from "react";
import { listDocuments } from "../api";

interface Props {
  open: boolean;
  onClose: () => void;
  onPick: (id: string) => void;
}

export function OpenDialog(props: Props): JSX.Element | null {
  const [items, setItems] = React.useState<
    Array<{ id: string; title: string; updated_at: string }>
  >([]);
  const [err, setErr] = React.useState("");

  React.useEffect(() => {
    if (!props.open) return;
    listDocuments()
      .then(setItems)
      .catch((e: unknown) => setErr(String(e)));
  }, [props.open]);

  if (!props.open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Abrir documento">
      <div className="modal" data-nac-id="yuemail.doc.open_modal" data-nac-role="dialog">
        <h2>Abrir documento</h2>
        {err && <p style={{ color: "var(--accent-rose)" }}>{err}</p>}
        {items.length === 0 ? (
          <p>No hay documentos guardados.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {items.map((it) => (
              <li key={it.id} style={{ padding: 8 }}>
                <button
                  type="button"
                  className="btn"
                  style={{ width: "100%", textAlign: "left" }}
                  onClick={() => props.onPick(it.id)}
                  data-nac-id={`yuemail.doc.open_item.${it.id}`}
                  data-nac-role="button"
                  data-nac-action="open_document"
                >
                  <strong>{it.title || "(sin titulo)"}</strong>
                  <br />
                  <small style={{ color: "var(--fg-muted)" }}>
                    {new Date(it.updated_at).toLocaleString("es-AR")}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
          <button type="button" className="btn" onClick={props.onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
