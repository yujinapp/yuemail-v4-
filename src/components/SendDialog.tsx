import React from "react";

interface Props {
  open: boolean;
  initialTo: string;
  initialSubject: string;
  onClose: () => void;
  onSend: (payload: {
    to: string;
    subject: string;
    body: string;
    attachDoc: boolean;
  }) => void;
}

export function SendDialog(props: Props): JSX.Element | null {
  const [to, setTo] = React.useState(props.initialTo);
  const [subject, setSubject] = React.useState(props.initialSubject);
  const [body, setBody] = React.useState("Hola,\n\nTe envio el documento.\n\nSaludos,");
  const [attach, setAttach] = React.useState(true);

  React.useEffect(() => {
    if (props.open) {
      setTo(props.initialTo);
      setSubject(props.initialSubject);
    }
  }, [props.open, props.initialTo, props.initialSubject]);

  if (!props.open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Enviar correo">
      <div
        className="modal"
        data-nac-id="yuemail.email.modal"
        data-nac-role="dialog"
      >
        <h2>Enviar correo</h2>
        <div className="field">
          <label htmlFor="to-input">Destinatarios (separados por coma)</label>
          <input
            id="to-input"
            type="text"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            data-nac-id="yuemail.email.to"
            data-nac-role="textbox"
          />
        </div>
        <div className="field">
          <label htmlFor="subj-input">Asunto</label>
          <input
            id="subj-input"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            data-nac-id="yuemail.email.subject"
            data-nac-role="textbox"
          />
        </div>
        <div className="field">
          <label htmlFor="body-input">Cuerpo</label>
          <textarea
            id="body-input"
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            data-nac-id="yuemail.email.body"
            data-nac-role="textbox"
          />
        </div>
        <div className="row">
          <label>
            <input
              type="checkbox"
              checked={attach}
              onChange={(e) => setAttach(e.target.checked)}
              data-nac-id="yuemail.email.attach"
              data-nac-role="checkbox"
              data-nac-action="toggle_attachment"
            />
            {" Adjuntar documento como .docx"}
          </label>
        </div>
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
          <button
            type="button"
            className="btn"
            onClick={props.onClose}
            data-nac-id="yuemail.email.cancel"
            data-nac-role="button"
            data-nac-action="cancel"
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              props.onSend({ to, subject, body, attachDoc: attach })
            }
            data-nac-id="yuemail.email.send"
            data-nac-role="button"
            data-nac-action="send_email"
          >
            Enviar
          </button>
        </div>
      </div>
    </div>
  );
}
