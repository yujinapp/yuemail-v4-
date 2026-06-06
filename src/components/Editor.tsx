import React from "react";
import type { Document, DocBlock } from "../types";

interface EditorProps {
  doc: Document;
  setDoc: (d: Document) => void;
}

export function Editor({ doc, setDoc }: EditorProps): JSX.Element {
  function updateTitle(title: string): void {
    setDoc({ ...doc, title });
  }
  function updateBlock(idx: number, next: DocBlock): void {
    const blocks = doc.blocks.slice();
    blocks[idx] = next;
    setDoc({ ...doc, blocks });
  }
  function removeBlock(idx: number): void {
    const blocks = doc.blocks.slice();
    blocks.splice(idx, 1);
    setDoc({ ...doc, blocks });
  }
  function addParagraph(): void {
    setDoc({
      ...doc,
      blocks: [...doc.blocks, { kind: "paragraph", text: "" }],
    });
  }

  return (
    <div
      className="editor"
      data-nac-id="yuemail.doc.editor"
      data-nac-role="document_editor"
    >
      <input
        type="text"
        className="title-input"
        value={doc.title}
        onChange={(e) => updateTitle(e.target.value)}
        aria-label="Titulo del documento"
        data-nac-id="yuemail.doc.title"
        data-nac-role="textbox"
        data-nac-action="edit_title"
      />
      <div className="blocks">
        {doc.blocks.map((block, i) => (
          <BlockView
            key={i}
            block={block}
            index={i}
            onChange={(next) => updateBlock(i, next)}
            onRemove={() => removeBlock(i)}
          />
        ))}
        {doc.blocks.length === 0 && (
          <p style={{ color: "var(--fg-muted)", fontStyle: "italic" }}>
            Vacio. Encende el microfono y dicta, o agrega un parrafo.
          </p>
        )}
      </div>
      <div style={{ marginTop: 16 }}>
        <button
          type="button"
          className="btn"
          onClick={addParagraph}
          data-nac-id="yuemail.doc.add_paragraph"
          data-nac-role="button"
          data-nac-action="add_paragraph"
        >
          Agregar parrafo
        </button>
      </div>
    </div>
  );
}

function BlockView(props: {
  block: DocBlock;
  index: number;
  onChange: (next: DocBlock) => void;
  onRemove: () => void;
}): JSX.Element {
  const { block, index, onChange, onRemove } = props;
  if (block.kind === "paragraph") {
    return (
      <div
        className="block"
        data-nac-id={`yuemail.doc.block.${index}`}
        data-nac-role="paragraph_block"
      >
        <button
          type="button"
          className="remove"
          onClick={onRemove}
          aria-label={`Borrar bloque ${index + 1}`}
          data-nac-id={`yuemail.doc.block.${index}.remove`}
          data-nac-role="button"
          data-nac-action="remove_block"
        >
          x
        </button>
        <textarea
          value={block.text}
          onChange={(e) => onChange({ kind: "paragraph", text: e.target.value })}
          aria-label={`Parrafo ${index + 1}`}
          data-nac-id={`yuemail.doc.block.${index}.text`}
          data-nac-role="textbox"
          data-nac-action="edit_paragraph"
        />
      </div>
    );
  }
  return (
    <div
      className="block"
      data-nac-id={`yuemail.doc.block.${index}`}
      data-nac-role="signature_block"
    >
      <button
        type="button"
        className="remove"
        onClick={onRemove}
        aria-label={`Borrar firma ${index + 1}`}
        data-nac-id={`yuemail.doc.block.${index}.remove`}
        data-nac-role="button"
        data-nac-action="remove_block"
      >
        x
      </button>
      <img
        className="signature"
        src={`data:image/png;base64,${block.png_base64}`}
        alt={`Firma insertada en bloque ${index + 1}`}
      />
    </div>
  );
}
