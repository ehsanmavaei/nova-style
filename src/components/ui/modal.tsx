"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./button";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  closeLabel: string;
  /** Default `max-w-lg`; `wide` (~880px); `xl` (~896px) for two-column admin forms. */
  size?: "default" | "wide" | "xl";
  /** Icon X in the header instead of a text cancel button. */
  closeAsIcon?: boolean;
  footer?: ReactNode;
};

const PANEL_MAX = {
  default: "max-w-lg",
  wide: "max-w-[880px]",
  xl: "max-w-4xl",
} as const;

export function Modal({
  open,
  onClose,
  title,
  children,
  closeLabel,
  size = "default",
  closeAsIcon = false,
  footer,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className={`flex w-full ${PANEL_MAX[size]} max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-gray-200`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-100 px-4 pb-3 pt-4">
          <h2 id="modal-title" className="text-lg font-semibold text-gray-900">
            {title}
          </h2>
          {closeAsIcon ? (
            <button
              type="button"
              className="btn-icon -me-1 shrink-0"
              onClick={onClose}
              aria-label={closeLabel}
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          ) : (
            <Button type="button" variant="ghost" onClick={onClose} aria-label={closeLabel}>
              {closeLabel}
            </Button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:overflow-y-visible">{children}</div>
        {footer ? (
          <div className="sticky bottom-0 shrink-0 border-t border-gray-100 bg-white px-4 py-3">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
