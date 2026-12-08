"use client";

import { useActionState } from "react";

type State = { error?: string; ok?: string } | undefined;

/** Formulário que mostra o resultado (erro ou sucesso) da ação do servidor. */
export function ActionForm({
  action,
  children,
  className,
  submit = "Salvar",
  resetOnOk = false,
}: {
  action: (s: State, f: FormData) => Promise<State>;
  children: React.ReactNode;
  className?: string;
  submit?: string;
  resetOnOk?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className} key={resetOnOk && state?.ok ? Math.random() : undefined}>
      {children}
      <div className="mt-3 flex items-center gap-3">
        <button className="btn" disabled={pending}>
          {pending ? "Salvando…" : submit}
        </button>
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
        {state?.ok && <span className="text-sm text-emerald-700">{state.ok}</span>}
      </div>
    </form>
  );
}
