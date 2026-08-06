// src/components/dashboard/StatusBadge.jsx

import React from "react";

const statusStyles = {
  Completed: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-200 dark:ring-emerald-900/40",
  Pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 dark:bg-amber-900/20 dark:text-amber-200 dark:ring-amber-900/40",
  Cancelled: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-100 dark:bg-rose-900/20 dark:text-rose-200 dark:ring-rose-900/40",
};

export function StatusBadge({ status }) {
  const baseClasses =
    "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors duration-200";
  const variantClasses = statusStyles[status] || statusStyles.Completed;

  return (
    <span className={`${baseClasses} ${variantClasses}`}>
      <span
        className="mr-1 h-1.5 w-1.5 rounded-full bg-current opacity-80"
        aria-hidden="true"
      />
      {status}
    </span>
  );
}