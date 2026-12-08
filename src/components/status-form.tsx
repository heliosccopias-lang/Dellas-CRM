"use client";

import { useActionState } from "react";

type State = { error?: string; ok?: string } | undefined;

/**
 * Formulário que mostra "Salvo" ou o erro ao lado do botão.
 * O botão fica dentro de children; use confirm para pedir confirmação antes de enviar.
 */
export function StatusForm({
  action,
  children,
  className,
  confirm: confirmText,
}: {
  action: (s: State, f: FormData) => Promise<State>;
  children: React.ReactNode;
  className?: string;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {(state?.error || state?.ok) && (
        <span className={`self-center text-sm ${state.error ? "text-red-600" : "text-emerald-700"}`}>
          {state.error ?? state.ok}
        </span>
      )}
    </form>
  );
}
