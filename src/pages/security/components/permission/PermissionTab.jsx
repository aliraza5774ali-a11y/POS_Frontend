import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCatalog } from "../../../../features/accessControl/accessControlSlice";
import { buildPermissionTree } from "../../../groups/BuildPermissionTree";
import { ChevronDown, ChevronRight, Search, Folder, FileText } from "lucide-react";

// ── Recursive folder/leaf row ───────────────────────────────────────────────
// parent/group nodes render as collapsible folders with a count badge;
// action nodes (READ/CREATE/UPDATE/DELETE/PRINT) render as leaf rows.
function TreeRow({ node, depth, openKeys, toggleOpen, forceOpen }) {
  const isLeaf = !node.children || node.children.length === 0;
  const isOpen = forceOpen || openKeys[node.key];

  if (isLeaf) {
    return (
      <div
        className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50/70 transition-colors"
        style={{ paddingLeft: `${12 + depth * 20}px` }}
      >
        <FileText size={13} className="text-slate-300 shrink-0" />
        <span className="text-[12px] text-slate-500 font-mono truncate">{node.rawItem?.permission_key}</span>
        <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded border bg-slate-100 text-slate-600 border-slate-200 shrink-0">
          {node.title}
        </span>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => toggleOpen(node.key)}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-50/70 transition-colors text-left"
        style={{ paddingLeft: `${12 + depth * 20}px` }}
      >
        {isOpen ? (
          <ChevronDown size={13} className="text-slate-400 shrink-0" />
        ) : (
          <ChevronRight size={13} className="text-slate-400 shrink-0" />
        )}
        <Folder size={14} className="text-blue-400 shrink-0" />
        <span className="text-[12.5px] font-semibold text-slate-800 truncate">{node.title}</span>
        <span className="ml-auto text-[10.5px] font-medium text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full shrink-0">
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
            />
          ))}
        </div>
      )}
    </div>
  );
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

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return catalog;
    return catalog.filter(
      (p) =>
        String(p.permission_key || "").toLowerCase().includes(term) ||
        String(p.module || "").toLowerCase().includes(term) ||
        String(p.description || "").toLowerCase().includes(term)
    );
  }, [catalog, q]);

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
  }, [tree]);

  const toggleOpen = (key) => {
    setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isSearching = q.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border-l-4 sm:border-l-8 border-blue-600 overflow-hidden">
        <div className="p-6 space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Search size={20} className="text-blue-600" />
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
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400"
              />
            </div>
            <div className="text-sm text-slate-500 whitespace-nowrap">
              {catalogLoading ? "Loading..." : `${totalLeafCount} permission${totalLeafCount === 1 ? "" : "s"}`}
            </div>
          </div>

          {!catalogLoading && tree.length === 0 ? (
            <div className="border border-slate-200 rounded-lg p-10 text-center text-slate-500">
              No permissions found
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg shadow-sm overflow-hidden bg-white">
              <div className="max-h-[560px] overflow-auto divide-y divide-slate-50">
                {catalogLoading ? (
                  <div className="px-4 py-8 text-center text-slate-400 text-sm">Loading permissions…</div>
                ) : (
                  tree.map((node) => (
                    <TreeRow
                      key={node.key}
                      node={node}
                      depth={0}
                      openKeys={openKeys}
                      toggleOpen={toggleOpen}
                      forceOpen={isSearching} // auto-expand every level while searching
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