import React from "react";
import { Save } from "lucide-react";

/**
 * SavePermissionsButton
 * ------------------------------------------------------------------
 * Thin presentational wrapper — disabled until the parent marks the
 * draft dirty, shows a spinner label while `saving` is true.
 * ------------------------------------------------------------------
 */
export default function SavePermissionsButton({ onSave, saving = false, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onSave}
      disabled={disabled || saving}
      className="flex items-center gap-1.5 rounded-md bg-primary-500 px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Save size={14} />
      {saving ? "Saving..." : "Save Changes"}
    </button>
  );
}