import React from "react";
import { motion } from "framer-motion";

/**
 * Labeled form field wrapper. Kept intentionally simple so it drops into
 * any form without imposing its own input styling — inputs bring their own
 * classes and this just handles the label/required dot.
 */
export function Field({ label, required, children, className = "" }) {
  return (
    <label className={`block ${className}`.trim()}>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-teal-600">*</span>}
      </span>
      {children}
    </label>
  );
}

/**
 * Inline alert banner for form-level errors/success messages.
 * Renders nothing when `message` is falsy so it's safe to always mount.
 */
export function StatusAlert({ message, type = "error" }) {
  if (!message) return null;

  const styles = {
    error: "border-red-200 bg-red-50 text-red-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    info: "border-teal-200 bg-teal-50 text-teal-700",
  };

  return (
    <div
      className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
        styles[type] || styles.error
      }`}
    >
      {message}
    </div>
  );
}

/**
 * Compact POS-style action button.
 *
 * - Supports `variant="primary" | "outline" | "danger" | "ghost"`
 * - `iconOnly` for circular icon buttons (no text, fixed size)
 * - Framer Motion hover/tap scale + shadow
 *
 * Typical usage:
 *   <ActionButton icon={<MdRefresh />} label="Refresh" />
 *   <ActionButton icon={<MdPrint />} iconOnly />
 */
export function ActionButton({
  icon,
  label,
  onClick,
  disabled = false,
  variant = "outline",
  iconOnly = false,
  className = "",
  type = "button",
}) {
  const base =
    "inline-flex items-center justify-center rounded-full border text-[11px] font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-100";

  const variants = {
    primary:
      "border-transparent bg-indigo-600 text-white shadow-sm hover:bg-indigo-700",
    outline:
      "border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-indigo-600",
    danger:
      "border-rose-200 bg-rose-50 text-rose-600 shadow-sm hover:bg-rose-100",
    ghost:
      "border-transparent bg-transparent text-slate-500 hover:bg-slate-100",
  };

  const size = iconOnly ? "h-8 w-8 px-0" : "h-8 px-3 gap-2";

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={`${base} ${variants[variant] || variants.outline} ${size} ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      } ${className}`.trim()}
    >
      {icon ? <span className="h-4 w-4">{icon}</span> : null}
      {!iconOnly && label ? (
        <span className="whitespace-nowrap">{label}</span>
      ) : null}
    </motion.button>
  );
}

/**
 * Dashboard card container.
 *
 * - White background, subtle slate border, rounded-2xl, shadow-sm
 * - Accepts `className` to tweak padding, accent borders, etc.
 *
 * Typical usage:
 *   <Card className="p-4">...</Card>
 *   <Card className="p-6 border-l-[6px] border-l-indigo-600">...</Card>
 */
export function Card({ children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`.trim()}
    >
      {children}
    </div>
  );
}

/**
 * Section header used above cards/tables.
 *
 * Props:
 *  - title: main heading
 *  - description: small helper text
 *  - icon: React node (usually an icon component)
 *  - action: right-aligned actions (buttons, filters, etc.)
 */
export function SectionHeader({ title, description, icon, action }) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        {icon && (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            {icon}
          </div>
        )}
        <div>
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          {description ? (
            <p className="text-xs text-slate-500">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="flex items-center gap-3">{action}</div> : null}
    </div>
  );
}

/**
 * Table empty/loading state helper.
 *
 * - `message` is the text to show
 * - Drop inside a <td colSpan={...}> for table states
 */
export function TableState({ message }) {
  return (
    <div className="flex items-center justify-center rounded-2xl bg-slate-50 px-4 py-6 text-center text-[12px] text-slate-500">
      {message}
    </div>
  );
}

// In PageShell.jsx

export function StatusChip({
  label,
  tone = "emerald", // emerald | amber | slate | rose | indigo
  className = "",
}) {
  const tones = {
    emerald:
      "bg-emerald-50 text-emerald-700 border-emerald-100",
    amber:
      "bg-amber-50 text-amber-700 border-amber-100",
    slate:
      "bg-slate-50 text-slate-600 border-slate-200",
    rose:
      "bg-rose-50 text-rose-700 border-rose-100",
    indigo:
      "bg-indigo-50 text-indigo-700 border-indigo-100",
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tones[tone] || tones.slate} ${className}`.trim()}
    >
      {label}
    </span>
  );
}
/**
 * Page shell with enter/exit animation and centered content.
 *
 * Wraps the main content of a page:
 *   <PageShell>
 *     <Card>...</Card>
 *   </PageShell>
 */
export function PageShell({
  children,
  className = "",
  contentClassName = "",
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={`page-shell w-full pb-14 sm:pb-16 lg:pb-20 ${className}`.trim()}
    >
      <div
        className={`mx-auto flex w-full max-w-7xl flex-col gap-5 sm:gap-6 lg:gap-7 ${contentClassName}`.trim()}
      >
        {children}
      </div>
    </motion.section>
  );
}