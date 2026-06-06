import React from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (png_base64: string) => void;
}

export function SignaturePad({ open, onClose, onSave }: Props): JSX.Element | null {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const drawing = React.useRef(false);
  const last = React.useRef<{ x: number; y: number } | null>(null);
  const [typedName, setTypedName] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#faf6f0";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#0e0d0c";
    ctx.lineCap = "round";
  }, [open]);

  function pointer(e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  }

  function startDraw(e: React.PointerEvent<HTMLCanvasElement>): void {
    drawing.current = true;
    last.current = pointer(e);
  }
  function moveDraw(e: React.PointerEvent<HTMLCanvasElement>): void {
    if (!drawing.current) return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx || !last.current) return;
    const cur = pointer(e);
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(cur.x, cur.y);
    ctx.stroke();
    last.current = cur;
  }
  function endDraw(): void {
    drawing.current = false;
    last.current = null;
  }

  function clear(): void {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#faf6f0";
    ctx.fillRect(0, 0, c.width, c.height);
  }

  function bakeTyped(): void {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    clear();
    ctx.fillStyle = "#0e0d0c";
    ctx.font = "italic 56px serif";
    ctx.textBaseline = "middle";
    ctx.fillText(typedName || "Firma", 24, c.height / 2);
  }

  function save(): void {
    const c = canvasRef.current;
    if (!c) return;
    const url = c.toDataURL("image/png");
    const b64 = url.replace(/^data:image\/png;base64,/, "");
    onSave(b64);
  }

  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Guardar firma">
      <div
        className="modal"
        data-nac-id="yuemail.signature.modal"
        data-nac-role="dialog"
      >
        <h2>Guardar firma</h2>
        <p style={{ color: "var(--fg-muted)", marginTop: 0 }}>
          Dibuja con el mouse o el dedo, o escribi tu nombre y pulsa Generar.
        </p>
        <canvas
          ref={canvasRef}
          className="sig-canvas"
          width={640}
          height={200}
          onPointerDown={startDraw}
          onPointerMove={moveDraw}
          onPointerUp={endDraw}
          onPointerCancel={endDraw}
          onPointerLeave={endDraw}
          aria-label="Area para dibujar la firma"
          data-nac-id="yuemail.signature.canvas"
          data-nac-role="canvas"
          data-nac-action="draw_signature"
        />
        <div className="row" style={{ marginTop: 8 }}>
          <input
            type="text"
            value={typedName}
            onChange={(e) => setTypedName(e.target.value)}
            placeholder="Tu nombre"
            aria-label="Nombre para firma cursiva"
            data-nac-id="yuemail.signature.typed_name"
            data-nac-role="textbox"
          />
          <button
            type="button"
            className="btn"
            onClick={bakeTyped}
            data-nac-id="yuemail.signature.bake"
            data-nac-role="button"
            data-nac-action="bake_typed_signature"
          >
            Generar
          </button>
          <button
            type="button"
            className="btn"
            onClick={clear}
            data-nac-id="yuemail.signature.clear"
            data-nac-role="button"
            data-nac-action="clear_canvas"
          >
            Limpiar
          </button>
        </div>
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
          <button
            type="button"
            className="btn"
            onClick={onClose}
            data-nac-id="yuemail.signature.cancel"
            data-nac-role="button"
            data-nac-action="cancel"
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={save}
            data-nac-id="yuemail.signature.save"
            data-nac-role="button"
            data-nac-action="save_signature"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}
