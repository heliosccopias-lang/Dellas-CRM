"use client";

import { useActionState, useRef, useEffect } from "react";
import { simulateAction } from "../actions";

export function SimForm({ phone }: { phone: string }) {
  const [state, action, pending] = useActionState(simulateAction, { at: 0 });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.at && !state.error) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-2">
      <input type="hidden" name="phone" value={phone} />
      <div className="flex gap-2">
        <input name="text" className="input" placeholder="Ex.: oi, queria marcar um corte amanhã à tarde" autoComplete="off" autoFocus />
        <button className="btn" disabled={pending}>{pending ? "…" : "Enviar"}</button>
      </div>
      {pending && <p className="text-sm text-stone-500">A secretária está digitando…</p>}
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
