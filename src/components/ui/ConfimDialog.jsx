import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  MdDeleteOutline,
  MdWarningAmber,
  MdInfoOutline,
  MdCheckCircleOutline,
  MdClose,
} from "react-icons/md";

let resolvePendingConfirm = null;

/**
 * confirmAction({ title, message, confirmLabel, cancelLabel, type })
 * Returns a Promise<boolean> — true if confirmed, false if cancelled/dismissed.
 *
 * type: "danger" | "warning" | "info" | "success"  (default: "danger")
 */
export function confirmAction({
  title = "Confirm action",
  message = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  type = "danger",
} = {}) {
  return new Promise((resolve) => {
    // If a dialog is already pending, resolve it false before opening a new one.
    if (resolvePendingConfirm) resolvePendingConfirm(false);
    resolvePendingConfirm = resolve;
    window.dispatchEvent(
      new CustomEvent("confirm-dialog:open", {
        detail: { title, message, confirmLabel, cancelLabel, type },
      }),
    );
  });
}

const TYPE_STYLES = {
  danger: {
    icon: MdDeleteOutline,
    iconWrap: "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400",
    confirmBtn: "bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-300",
    ring: "focus-visible:ring-rose-300",
  },
  warning: {
    icon: MdWarningAmber,
    iconWrap: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
    confirmBtn: "bg-amber-600 hover:bg-amber-700 focus-visible:ring-amber-300",
    ring: "focus-visible:ring-amber-300",
  },
  info: {
    icon: MdInfoOutline,
    iconWrap: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
    confirmBtn: "bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-300",
    ring: "focus-visible:ring-blue-300",
  },
  success: {
    icon: MdCheckCircleOutline,
    iconWrap: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
    confirmBtn: "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-300",
    ring: "focus-visible:ring-emerald-300",
  },
};

const DEFAULT_CONFIG = {
  title: "Confirm action",
  message: "Are you sure you want to continue?",
  confirmLabel: "Confirm",
  cancelLabel: "Cancel",
  type: "danger",
};

export function ConfirmDialogProvider() {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  useEffect(() => {
    const handler = (event) => {
      setConfig({ ...DEFAULT_CONFIG, ...event.detail });
      setIsOpen(true);
    };
    window.addEventListener("confirm-dialog:open", handler);
    return () => window.removeEventListener("confirm-dialog:open", handler);
  }, []);

  const closeDialog = useCallback((value) => {
    setIsOpen(false);
    if (resolvePendingConfirm) {
      resolvePendingConfirm(value);
      resolvePendingConfirm = null;
    }
  }, []);

  // Keyboard: Enter confirms, Escape cancels.
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDialog(false);
      } else if (e.key === "Enter") {
        e.preventDefault();
        closeDialog(true);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeDialog]);

  const { icon: Icon, iconWrap, confirmBtn, ring } = TYPE_STYLES[config.type] || TYPE_STYLES.danger;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="confirm-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/55 px-4 backdrop-blur-sm"
          onClick={() => closeDialog(false)}
        >
          <motion.div
            key="confirm-panel"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-message"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${iconWrap}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h3 id="confirm-dialog-title" className="text-[15px] font-bold text-slate-900 dark:text-slate-50">
                    {config.title}
                  </h3>
                  <p id="confirm-dialog-message" className="mt-1 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {config.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => closeDialog(false)}
                className="shrink-0 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Dismiss"
              >
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => closeDialog(false)}
                className={`rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-600 outline-none transition hover:bg-slate-50 focus-visible:ring-2 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 ${ring}`}
              >
                {config.cancelLabel}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => closeDialog(true)}
                className={`rounded-xl px-4 py-2 text-[13px] font-semibold text-white outline-none transition focus-visible:ring-2 ${confirmBtn}`}
              >
                {config.confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}