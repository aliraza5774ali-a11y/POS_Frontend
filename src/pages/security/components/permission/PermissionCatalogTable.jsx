import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";

// ── PermissionCatalogTable ──────────────────────────────────────────────────
//
// Flat, searchable table of every permission in the catalog — Module /
// Resource / Action / Permission Key / Description — mirroring the
// ac_modules -> ac_resources -> ac_actions -> ac_permission schema.
// Pulls from the same `catalog` array PermissionTab already has in Redux
// (via fetchCatalog), so there's no second fetch here.

function parsePermissionKey(key = "") {
  const parts = String(key).split(".");
  if (parts.length >= 3) {
    return {
      module: parts[0],
      resource: parts[1],
      action: parts.slice(2).join("."),
    };
  }
  if (parts.length === 2) {
    return { module: parts[0], resource: "—", action: parts[1] };
  }
  return { module: parts[0] || "—", resource: "—", action: "—" };
}

export default function PermissionCatalogTable({ catalog = [], loading = false }) {
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = catalog.map((p) => ({
      ...p,
      ...parsePermissionKey(p.permission_key),
    }));

    const filtered = term
      ? list.filter(
          (p) =>
            String(p.permission_key || "").toLowerCase().includes(term) ||
            String(p.module || "").toLowerCase().includes(term) ||
            String(p.resource || "").toLowerCase().includes(term) ||
            String(p.action || "").toLowerCase().includes(term) ||
            String(p.description || "").toLowerCase().includes(term),
        )
      : list;

    return filtered.sort((a, b) => String(a.permission_key).localeCompare(String(b.permission_key)));
  }, [catalog, q]);

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border-l-4 sm:border-l-8 border-blue-600 overflow-hidden">
      <div className="p-6 space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Search size={20} className="text-blue-600" />
            </div>
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">All Permissions</h2>
            <p className="text-gray-500 text-sm">
              Every permission registered in the system, broken down by module, resource, and action.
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
              placeholder="Search module, resource, action, or key..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div className="text-sm text-slate-500 whitespace-nowrap">
            {loading ? "Loading..." : `${rows.length} permission${rows.length === 1 ? "" : "s"}`}
          </div>
        </div>

        {!loading && rows.length === 0 ? (
          <div className="border border-slate-200 rounded-lg p-10 text-center text-slate-500">
            No permissions found
          </div>
        ) : (
          <div className="border border-slate-200 rounded-lg shadow-sm overflow-hidden bg-white">
            <div className="max-h-[480px] overflow-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/70 sticky top-0 z-10">
                  <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="w-12 py-3 pl-4 pr-3">#</th>
                    <th className="px-3 py-3">Module</th>
                    <th className="px-3 py-3">Resource</th>
                    <th className="px-3 py-3">Action</th>
                    <th className="px-3 py-3">Permission Key</th>
                    <th className="px-3 py-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 bg-white">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400 text-sm">
                        Loading permissions…
                      </td>
                    </tr>
                  ) : (
                    rows.map((p, index) => (
                      <tr key={p.id ?? p.permission_key} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 pl-4 pr-3 text-[11px] font-mono text-slate-400">{index + 1}</td>
                        <td className="px-3 py-3">
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                            {p.module}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-[13px] text-slate-700">{p.resource}</td>
                        <td className="px-3 py-3">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border bg-slate-100 text-slate-600 border-slate-200">
                            {p.action}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-[12px] font-mono text-slate-600">{p.permission_key}</td>
                        <td className="px-3 py-3 text-[12px] text-slate-500">{p.description || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}