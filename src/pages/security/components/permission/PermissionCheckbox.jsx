import React from "react";

// Derives a short label from the tail of the permission key, e.g.
// "ITEMS.CREATE" -> "Create". Falls back to the full key if it can't split.
function labelFromKey(key) {
  const parts = key?.split(".") || [];
  const tail = parts[parts.length - 1] || key;
  return tail ? tail.charAt(0) + tail.slice(1).toLowerCase() : "";
}

export default function PermissionCheckbox({ permission, checked, onToggle }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={() => onToggle(permission)}
        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
      />
      {permission.label || labelFromKey(permission.permission_key)}
    </label>
  );
}