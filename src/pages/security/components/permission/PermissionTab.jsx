import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCatalog } from "../../../../features/accessControl/accessControlSlice";
import { buildPermissionTree } from "../../../groups/BuildPermissionTree";
import {
  ChevronDown,
  ChevronRight,
  Search,
  Folder,
  FileText,
  ShieldCheck,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";

// ── Action badge color map ──────────────────────────────────────────────────
// Keys are matched against node.title (the action label, e.g. "READ").
// Falls back to slate if the action isn't recognized.
const ACTION_STYLES = {
  READ: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CREATE: "bg-[#1ec2bc]/10 text-[#0f9c96] border-[#1ec2bc]/30",
  UPDATE: "bg-amber-50 text-amber-700 border-amber-200",
  DELETE: "bg-rose-50 text-rose-700 border-rose-200",
  PRINT: "bg-purple-50 text-purple-700 border-purple-200",
};
const DEFAULT_ACTION_STYLE = "bg-slate-100 text-slate-600 border-slate-200";

function getActionStyle(title) {
  const key = String(title || "").toUpperCase();
  return ACTION_STYLES[key] || DEFAULT_ACTION_STYLE;
}

// ── Highlight matched search term within a string ──────────────────────────
function Highlight({ text, term }) {
  const str = String(text || "");
  if (!term) return <>{str}</>;
  const idx = str.toLowerCase().indexOf(term.toLowerCase());
  if (idx === -1) return <>{str}</>;
  const before = str.slice(0, idx);
  const match = str.slice(idx, idx + term.length);
  const after = str.slice(idx + term.length);
  return (
    <>
      {before}
      <mark className="bg-yellow-200 text-slate-900 rounded-sm px-0.5">{match}</mark>
      {after}
    </>
  );
}

// ── Recursive folder/leaf row ───────────────────────────────────────────────
function TreeRow({ node, depth, openKeys, toggleOpen, forceOpen, searchTerm }) {
  const isLeaf = !node.children || node.children.length === 0;
  const isOpen = forceOpen || openKeys[node.key];

  if (isLeaf) {
    return (
      <div
        className="relative flex items-center gap-2 pr-3 py-1.5 hover:bg-slate-50/70 transition-colors"
        style={{ paddingLeft: `${20 + depth * 20}px` }}
      >
        {depth > 0 && (
          <span
            className="absolute top-0 bottom-0 border-l border-slate-150"
            style={{ left: `${8 + (depth - 1) * 20}px` }}
            aria-hidden="true"
          />
        )}
        <FileText size={13} className="text-slate-300 shrink-0" />
        <span className="text-[12px] text-slate-500 font-mono truncate">
          <Highlight text={node.rawItem?.permission_key} term={searchTerm} />
        </span>
        <span
          className={`ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${getActionStyle(
            node.title
          )}`}
        >
          <Highlight text={node.title} term={searchTerm} />
        </span>
      </div>
    );
  }

  return (
    <div className="relative">
      {depth > 0 && (
        <span
          className="absolute top-0 bottom-0 border-l border-slate-150"
          style={{ left: `${8 + (depth - 1) * 20}px` }}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => toggleOpen(node.key)}
        className="w-full flex items-center gap-2 pr-3 py-2 hover:bg-slate-50/70 transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1ec2bc] focus-visible:ring-inset"
        style={{ paddingLeft: `${12 + depth * 20}px` }}
      >
        <ChevronRight
          size={13}
          className={`text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? "rotate-90" : "rotate-0"
          }`}
        />
        <Folder size={14} className="text-[#1ec2bc] shrink-0" />
        <span className="text-[12.5px] font-semibold text-slate-800 truncate">
          <Highlight text={node.title} term={searchTerm} />
        </span>
        <span
          className={`ml-auto text-[10.5px] font-medium px-1.5 py-0.5 rounded-full shrink-0 ${
            depth === 0 ? "text-slate-500 bg-slate-100" : "text-slate-400 bg-slate-50"
          }`}
        >
          {node.leafCount}
        </span>
      </button>

      {isOpen && (
        <div>
          {node.children.map((child) => (
            <TreeRow
              key={child.key}
              node={child}
              depth={depth + 1}
              openKeys={openKeys}
              toggleOpen={toggleOpen}
              forceOpen={forceOpen}
              searchTerm={searchTerm}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Skeleton row shown while the catalog is loading ─────────────────────────
function SkeletonRow({ depth = 0, width = "60%" }) {
  return (
    <div
      className="flex items-center gap-2 px-3 py-2"
      style={{ paddingLeft: `${12 + depth * 20}px` }}
    >
      <div className="w-3.5 h-3.5 rounded bg-slate-200 animate-pulse shrink-0" />
      <div
        className="h-3 rounded bg-slate-200 animate-pulse"
        style={{ width }}
      />
      <div className="ml-auto w-10 h-3.5 rounded-full bg-slate-200 animate-pulse shrink-0" />
    </div>
  );
}

function collectAllKeys(nodes, acc = {}) {
  for (const n of nodes) {
    if (n.children && n.children.length) {
      acc[n.key] = true;
      collectAllKeys(n.children, acc);
    }
  }
  return acc;
}

const AccessControlPermissions = () => {
  const dispatch = useDispatch();
  const {
    catalog = [], // flat array: [{ id, permission_key, module, description }]
    catalogLoading,
  } = useSelector((state) => state.accessControl);

  const [q, setQ] = useState("");
  const [openKeys, setOpenKeys] = useState({});

  useEffect(() => {
    if (!catalog.length) dispatch(fetchCatalog());
  }, [dispatch, catalog.length]);

  const term = q.trim();

  const filtered = useMemo(() => {
    const lower = term.toLowerCase();
    if (!lower) return catalog;
    return catalog.filter(
      (p) =>
        String(p.permission_key || "").toLowerCase().includes(lower) ||
        String(p.module || "").toLowerCase().includes(lower) ||
        String(p.description || "").toLowerCase().includes(lower)
    );
  }, [catalog, term]);

  // No assignment concept here — just grouping, so pass an empty Set.
  const tree = useMemo(() => buildPermissionTree(filtered, new Set()), [filtered]);

  const totalLeafCount = useMemo(
    () => tree.reduce((sum, n) => sum + n.leafCount, 0),
    [tree]
  );

  // Auto-expand every top-level node once loaded (matches previous "open by default" behavior)
  useEffect(() => {
    if (!tree.length) return;
    setOpenKeys((prev) => {
      const next = { ...prev };
      for (const n of tree) {
        if (next[n.key] == null) next[n.key] = true;
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tree.length]);

  const toggleOpen = (key) => {
    setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const expandAll = () => {
    const fullTree = buildPermissionTree(catalog, new Set());
    setOpenKeys(collectAllKeys(fullTree));
  };

  const collapseAll = () => {
    setOpenKeys({});
  };

  const isSearching = term.length > 0;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border-l-4 sm:border-l-8 border-[#1ec2bc] overflow-hidden">
        <div className="p-6 space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-lg bg-[#1ec2bc]/10 flex items-center justify-center">
                <ShieldCheck size={20} className="text-[#1ec2bc]" />
              </div>
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Permission Catalog</h2>
              <p className="text-gray-500 text-sm">
                Every permission in the system, grouped by module and sub-module — Stock &gt; Stock Transfer &gt; Create/Read/Update/Delete/Print.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative max-w-sm w-full">
              <Search size={16} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search permission key e.g. STOCK_TRANSFER.READ"
                className="w-full pl-9 pr-8 py-2 text-sm rounded-md border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1ec2bc] focus:border-transparent placeholder:text-slate-400"
              />
              {isSearching && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="text-sm text-slate-500 whitespace-nowrap">
              {catalogLoading ? "Loading..." : `${totalLeafCount} permission${totalLeafCount === 1 ? "" : "s"}`}
            </div>

            {!catalogLoading && !isSearching && (
              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={expandAll}
                  className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 px-2 py-1 rounded-md hover:bg-slate-50 transition-colors"
                >
                  <Maximize2 size={12} /> Expand all
                </button>
                <span className="text-slate-200">|</span>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 px-2 py-1 rounded-md hover:bg-slate-50 transition-colors"
                >
                  <Minimize2 size={12} /> Collapse all
                </button>
              </div>
            )}
          </div>

          {!catalogLoading && tree.length === 0 ? (
            <div className="border border-slate-200 rounded-lg p-10 text-center text-slate-500">
              {isSearching ? (
                <>
                  <p className="font-medium text-slate-600">No permissions match &ldquo;{term}&rdquo;</p>
                  <button
                    type="button"
                    onClick={() => setQ("")}
                    className="mt-2 text-sm text-blue-600 hover:underline"
                  >
                    Clear search
                  </button>
                </>
              ) : (
                "No permissions found"
              )}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg shadow-sm overflow-hidden bg-white">
              <div className="max-h-[560px] overflow-auto divide-y divide-slate-50">
                {catalogLoading ? (
                  <div>
                    <SkeletonRow depth={0} width="35%" />
                    <SkeletonRow depth={1} width="45%" />
                    <SkeletonRow depth={1} width="40%" />
                    <SkeletonRow depth={0} width="30%" />
                    <SkeletonRow depth={1} width="50%" />
                    <SkeletonRow depth={1} width="38%" />
                    <SkeletonRow depth={1} width="42%" />
                  </div>
                ) : (
                  tree.map((node) => (
                    <TreeRow
                      key={node.key}
                      node={node}
                      depth={0}
                      openKeys={openKeys}
                      toggleOpen={toggleOpen}
                      forceOpen={isSearching} // auto-expand every level while searching
                      searchTerm={term}
                    />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccessControlPermissions;