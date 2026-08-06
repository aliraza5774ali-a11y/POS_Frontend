import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Generic searchable select. Works with any { value, label } options array —
 * e.g. categories.map(c => ({ value: c.id, label: c.category_name })) from
 * a Redux slice, no adapter needed.
 *
 * Props:
 *  - label: optional field label (pass "" to omit, matches Sales.jsx usage)
 *  - value: currently selected value
 *  - onChange(value): called with the selected option's value
 *  - options: [{ value, label }]
 *  - placeholder: shown when nothing is selected / as search input placeholder
 *  - disabled: disables the control entirely
 */
export default function SearchableSelect({
  label,
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((o) => String(o.value) === String(value)) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => String(o.label).toLowerCase().includes(q));
  }, [options, query]);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reset the search text and highlight whenever the dropdown re-opens,
  // and whenever the selected value changes from outside (e.g. row reset).
  useEffect(() => {
    if (!open) {
      setQuery("");
      setHighlightedIndex(-1);
    }
  }, [open]);

  function openDropdown() {
    if (disabled) return;
    setOpen(true);
    setHighlightedIndex(-1);
    // Focus the search input on the next tick, after it renders.
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function selectOption(option) {
    onChange(option.value);
    setOpen(false);
    setQuery("");
  }

  function handleKeyDown(e) {
    if (!open) {
      if (e.key === "Enter" || e.key === "ArrowDown") {
        e.preventDefault();
        openDropdown();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.min(prev + 1, filteredOptions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
        selectOption(filteredOptions[highlightedIndex]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <span className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      )}

      {!open ? (
        <button
          type="button"
          disabled={disabled}
          onClick={openDropdown}
          className={`h-8 w-full truncate rounded-md border px-2.5 text-left text-[12px] outline-none transition ${
            disabled
              ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/50"
              : "border-slate-300 bg-white text-slate-800 hover:border-teal-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          }`}
        >
          {selectedOption ? selectedOption.label : (
            <span className="text-slate-400">{placeholder}</span>
          )}
        </button>
      ) : (
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlightedIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="h-8 w-full rounded-md border border-teal-400 bg-white px-2.5 text-[12px] text-slate-800 outline-none ring-2 ring-teal-100 dark:bg-slate-800 dark:text-slate-200"
          />
          <ul className="absolute left-0 top-full z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-[12px] italic text-slate-400">No matches found.</li>
            ) : (
              filteredOptions.map((option, index) => (
                <li
                  key={option.value}
                  // onMouseDown (not onClick) fires before the input's onBlur/outside-click
                  // handler, so selection registers instead of the dropdown closing first.
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectOption(option);
                  }}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={`cursor-pointer px-3 py-1.5 text-[12px] transition-colors ${
                    index === highlightedIndex
                      ? "bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300"
                      : "text-slate-700 dark:text-slate-200"
                  } ${String(option.value) === String(value) ? "font-semibold" : ""}`}
                >
                  {option.label}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}