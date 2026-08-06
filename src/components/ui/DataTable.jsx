import React from "react";
import { MdEdit, MdDelete, MdPrint, MdChevronLeft, MdChevronRight } from "react-icons/md";
import Button from "./Button";

export function TableShell({ children, className = "" }) {
  return (
    <div
      className={`w-full overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <table className="w-full text-left text-xs border-collapse">{children}</table>
    </div>
  );
}

export function TableHeadRow({ children, className = "" }) {
  return (
    <thead className="bg-slate-50 border-b border-slate-200 dark:bg-slate-800/80 dark:border-slate-700">
      <tr
        className={`text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 ${className}`}
      >
        {children}
      </tr>
    </thead>
  );
}

export function RowActions({ onEdit, onDelete, onPrint, className = "" }) {
  return (
    <div className={`flex items-center justify-end gap-1 ${className}`}>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          title="Edit"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-teal-50 hover:text-[#1ec2bc] dark:text-slate-400 dark:hover:bg-teal-950/40 dark:hover:text-[#1ec2bc]"
        >
          <MdEdit className="h-4 w-4" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          title="Delete"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
        >
          <MdDelete className="h-4 w-4" />
        </button>
      )}
      {onPrint && (
        <button
          type="button"
          onClick={onPrint}
          title="Print"
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-400"
        >
          <MdPrint className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function TablePagination({ page, totalPages, onChange, className = "" }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className={`flex items-center justify-end gap-3 pt-3 text-xs text-slate-600 dark:text-slate-400 ${className}`}>
      <span>
        Page <span className="font-semibold text-slate-800 dark:text-slate-200">{page}</span> of{" "}
        <span className="font-semibold text-slate-800 dark:text-slate-200">{totalPages}</span>
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="h-8 px-2.5"
          title="Previous Page"
        >
          <MdChevronLeft className="h-4 w-4" />
          <span>Prev</span>
        </Button>
        <Button
          variant="secondary"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className="h-8 px-2.5"
          title="Next Page"
        >
          <span>Next</span>
          <MdChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
