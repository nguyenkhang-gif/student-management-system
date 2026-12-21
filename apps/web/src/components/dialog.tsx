"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

interface DialogProps {
  title: string;
  /** Called on Escape. Leave it out when only an explicit button may close the dialog. */
  onEscape?: () => void;
  children: ReactNode;
}

/** A modal that is open for as long as it is rendered. */
export function Dialog({ title, onEscape, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // A layout effect closes the dialog before it leaves the page, which returns focus to the opener.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onEscape?.();
      }}
      onClose={(event) => {
        // Browsers may close on a repeated Escape even when cancel is prevented. Open it again.
        const dialog = event.currentTarget;
        if (dialog.isConnected && !dialog.open) dialog.showModal();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded border border-slate-300 p-6 backdrop:bg-black/40"
    >
      <h2 id="dialog-title" className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
