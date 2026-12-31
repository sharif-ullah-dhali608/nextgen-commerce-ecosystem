"use client";

import { createPortal } from "react-dom";
import { emitWaterRipple } from "@/components/auth/WaterGlassBackdrop";

interface StatusConfirmModalProps {
  open: boolean;
  isCurrentlyActive: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export function StatusConfirmModal({
  open,
  isCurrentlyActive,
  loading = false,
  onCancel,
  onConfirm,
}: StatusConfirmModalProps) {
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ece-status-confirm-title"
    >
      <div className="ece-glass-card w-full max-w-sm rounded-3xl p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-cyan-300/60 bg-cyan-400/10 text-2xl font-bold text-cyan-200">
          ?
        </div>

        <h3 id="ece-status-confirm-title" className="mt-4 text-xl font-bold text-white">
          Are you sure?
        </h3>
        <p className="mt-1.5 text-sm text-slate-200/85">
          You want to {isCurrentlyActive ? "deactivate" : "activate"} this item?
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              emitWaterRipple();
              void onConfirm();
            }}
            className="ece-save-btn rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-5 py-2.5 text-xs font-semibold text-slate-950 disabled:opacity-60"
          >
            {loading
              ? "Updating..."
              : isCurrentlyActive
              ? "Yes, deactivate it!"
              : "Yes, activate it!"}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
