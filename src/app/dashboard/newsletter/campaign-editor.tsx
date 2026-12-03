"use client";

import { useActionState, useState } from "react";
import { dispatchCampaign, editCampaign } from "./actions";

type Props = {
  id: string;
  version?: string;
  initialSubject?: string;
  initialBody?: string;
  sender: string;
  subscribers?: number;
};

export function CampaignEditor({
  id,
  version = "",
  initialSubject = "",
  initialBody = "",
  sender,
  subscribers = 0,
}: Props) {
  const [state, action, pending] = useActionState(
    editCampaign.bind(null, id, version),
    {},
  );
  const [sendState, sendAction, sending] = useActionState(
    dispatchCampaign.bind(null, id, version, subscribers),
    {},
  );
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [recipient, setRecipient] = useState(sender);
  const [preview, setPreview] = useState(false);
  const saved = Boolean(
    version &&
    body.trim() &&
    initialSubject === subject &&
    initialBody === body,
  );

  return (
    <>
      <form action={action} className="editor-form">
        <label className="field">
          Assunto
          <input
            name="subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={150}
            required
          />
        </label>
        <label className="field">
          Texto do e-mail
          <textarea
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={10}
            maxLength={8000}
          />
        </label>
        <div className="editor-actions">
          <button
            type="submit"
            name="intent"
            value="save"
            disabled={pending || sending}
          >
            Salvar edição
          </button>
          <button
            type="button"
            className="secondary"
            aria-expanded={preview}
            onClick={() => setPreview(!preview)}
          >
            {preview ? "Fechar prévia" : "Visualizar prévia"}
          </button>
        </div>
        <label className="field">
          Destinatário do teste
          <input
            name="recipient"
            type="email"
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
            maxLength={254}
          />
        </label>
        <div className="editor-actions">
          <button
            type="submit"
            name="intent"
            value="test"
            className="secondary"
            disabled={pending || sending}
          >
            Enviar teste
          </button>
        </div>
        {pending && <p role="status">Processando…</p>}
        {state.error && (
          <p role="alert" className="form-error">
            {state.error}
          </p>
        )}
        {state.message && <p role="status">{state.message}</p>}
      </form>
      {preview && (
        <section className="editor-card" aria-label="Prévia da newsletter">
          <h2 className="editor-message">{subject}</h2>
          <p className="editor-message">{body}</p>
          <p className="editor-meta">
            A edição enviada a inscritos inclui o link individual de
            descadastro.
          </p>
        </section>
      )}
      {saved && subscribers === 0 && (
        <p className="description">
          Ainda não há inscritos para receber esta edição.
        </p>
      )}
      {saved && subscribers > 0 && (
        <form className="editor-card" action={sendAction}>
          <details>
            <summary>
              Revisar disparo para {subscribers}{" "}
              {subscribers === 1 ? "inscrito" : "inscritos"}
            </summary>
            <h2 className="editor-message">{subject}</h2>
            <p className="editor-message">{body}</p>
            <label className="editor-check">
              <input type="checkbox" name="confirm" value="yes" required />
              Confirmo o envio desta edição para {subscribers}{" "}
              {subscribers === 1 ? "inscrito" : "inscritos"}.
            </label>
            <button type="submit" disabled={sending || pending}>
              Confirmar disparo
            </button>
            {sending && <p role="status">Registrando o disparo…</p>}
            {sendState.error && (
              <p role="alert" className="form-error">
                {sendState.error}
              </p>
            )}
          </details>
        </form>
      )}
    </>
  );
}
