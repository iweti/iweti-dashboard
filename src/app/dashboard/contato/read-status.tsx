"use client";

import { useActionState } from "react";
import { markContact } from "./actions";

export function ReadStatus({ id, read }: { id: string; read: boolean }) {
  const [state, action, pending] = useActionState(
    markContact.bind(null, id),
    {},
  );

  return (
    <form action={action}>
      <button
        type="submit"
        name="intent"
        value={read ? "unread" : "read"}
        className="secondary"
        disabled={pending}
      >
        {read ? "Marcar como não lida" : "Marcar como lida"}
      </button>
      {state.error && (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      )}
      {state.message && <p role="status">{state.message}</p>}
    </form>
  );
}
