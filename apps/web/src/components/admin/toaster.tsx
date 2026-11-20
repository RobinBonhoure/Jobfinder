"use client";

import { Toast } from "@base-ui/react/toast";
import type { ReactNode } from "react";

/** Toasts de l'admin (Base UI, ADR-011) : confirmations d'enregistrement, avec « Annuler » quand c'est possible. */
export function Toaster({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider timeout={6000}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="fixed right-5 bottom-5 z-50 flex w-[24rem] max-w-[calc(100vw-2.5rem)] flex-col gap-2 outline-none">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="rounded-lg border border-line-strong bg-surface shadow-[0_8px_24px_rgb(0_0_0/0.18)] transition-[opacity,translate] duration-200 data-ending-style:translate-y-2 data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0"
    >
      <Toast.Content className="flex items-start gap-3 px-4 py-3">
        <span
          aria-hidden
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${toast.type === "error" ? "bg-bad" : "bg-good"}`}
        />
        <div className="min-w-0 flex-1">
          <Toast.Title className="text-sm font-medium text-ink" />
          <Toast.Description className="mt-0.5 text-xs text-ink-3" />
        </div>
        <Toast.Action className="shrink-0 cursor-pointer rounded px-2 py-1 text-xs font-semibold text-accent hover:bg-sel" />
        <Toast.Close
          aria-label="Fermer"
          className="shrink-0 cursor-pointer rounded px-1.5 text-ink-3 hover:bg-surface-2 hover:text-ink"
        >
          ×
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}
