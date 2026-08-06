import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MdSearch, MdArrowForward } from "react-icons/md";
import usePermissions from "../../hooks/usePermissions.js";
import { SIDEBAR_CATALOG } from "../config/sidebarCatalog.js";


function isItemVisible(item, can) {
  const ownAccess = !item.permission || can(item.permission);
  if (!item.children) return ownAccess;
  return ownAccess || item.children.some((child) => isItemVisible(child, can));
}
// Flatten the existing sidebar catalog into a flat list of navigable
// leaf items (only items with a `path`), respecting permissions and
// carrying a breadcrumb-style group label for context in the palette.
function flattenCatalog(items, can, trail = []) {
  let out = [];
  for (const item of items) {
    if (!isItemVisible(item, can)) continue;

    const nextTrail = [...trail, item.label];

    // Only list it as a navigable result if the item itself has both a
    // path AND its own permission passes (a visible-via-children parent
    // with no path of its own shouldn't appear as a dead-end result).
    const ownAccess = !item.permission || can(item.permission);
    if (item.path && ownAccess) {
      out.push({
        id: item.id || item.path,
        label: item.label,
        path: item.path,
        group: trail.join(" / ") || null,
      });
    }

    if (item.children) {
      out = out.concat(flattenCatalog(item.children, can, nextTrail));
    }
  }
  return out;
}
export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const allItems = useMemo(() => flattenCatalog(SIDEBAR_CATALOG, can), [can]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 8);
    return allItems
      .filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          i.group?.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [query, allItems]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      // Focus after the mount/animation frame so autofocus is reliable.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => setActiveIndex(0), [query]);

  function go(item) {
    if (!item) return;
    navigate(item.path);
    onClose();
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[activeIndex]);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            onKeyDown={handleKeyDown}
          >
            <div className="flex items-center gap-2 border-b border-gray-100 px-3 py-2.5 dark:border-slate-800">
              <MdSearch className="text-[17px] text-gray-400 dark:text-slate-500 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages, e.g. 'sales', 'reorder'..."
                className="w-full bg-transparent text-[13px] text-gray-800 outline-none placeholder:text-gray-400 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <kbd className="hidden shrink-0 items-center rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] font-medium text-gray-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500 sm:flex">
                Esc
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto py-1.5">
              {results.length === 0 ? (
                <div className="px-4 py-8 text-center text-[12px] text-gray-400 dark:text-slate-500">
                  No matching pages.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={item.id}
                    onClick={() => go(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors ${
                      idx === activeIndex
                        ? "bg-teal-50 dark:bg-teal-400/10"
                        : "hover:bg-gray-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-gray-800 dark:text-slate-100">
                        {item.label}
                      </p>
                      {item.group && (
                        <p className="truncate text-[10.5px] text-gray-400 dark:text-slate-500">
                          {item.group}
                        </p>
                      )}
                    </div>
                    <MdArrowForward
                      className={`text-[13px] shrink-0 ${
                        idx === activeIndex
                          ? "text-teal-500"
                          : "text-gray-300 dark:text-slate-600"
                      }`}
                    />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}