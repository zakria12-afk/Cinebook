"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/actions";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
};

export function FormWithState({ action, children, className }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className={className} encType="multipart/form-data">
      {state.error && (
        <p className="mb-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="mb-4 rounded border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
          {state.success}
        </p>
      )}
      <fieldset disabled={pending} className="border-0 p-0">
        {children}
      </fieldset>
      {pending && (
        <p className="mt-3 text-sm text-muted">Working…</p>
      )}
    </form>
  );
}
