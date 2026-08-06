import { useEffect, useMemo, useState, memo } from "react";
import { MdRefresh, MdSearch } from "react-icons/md";
import axiosClient from "../../api/axiosClient";
import { toast } from "react-toastify";


function PageShell({ title, description, onRefresh, refreshing, children }) {
  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900">
      <main className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">{title}</h1>
            {description ? <p className="text-sm text-slate-400">{description}</p> : null}
          </div>
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex h-9 w-32 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1ec2bc] via-sky-500 to-blue-500 text-[12px] font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
            >
              <MdRefresh className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          ) : null}
        </header>
        {children}
      </main>
    </div>
  );
}

function Card({ className = "", children }) {
  return <div className={`rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 ${className}`}>{children}</div>;
}

function SectionHeader({ title, description, icon, action }) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1ec2bc]/10 text-[#149490]">{icon}</div>
        <div>
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          {description ? <p className="text-xs text-slate-500">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="flex items-center gap-3">{action}</div> : null}
    </div>
  );
}

function TableState({ message }) {
  return <div className="flex items-center justify-center rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">{message}</div>;
}

function ReorderIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h10M7 12h10M7 17h10M5 7h.01M5 12h.01M5 17h.01" />
    </svg>
  );
}

function PrinterIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 9V4h12v5M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v6H6v-6z" />
    </svg>
  );
}

function DownloadIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v10m0 0l4-4m-4 4l-4-4M4 17v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
    </svg>
  );
}

function StatusSpinner({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
      <path className="opacity-75" d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function toArray(payload) {
  if (Array.isArray(payload)) return payload;
  return payload?.data ?? [];
}

function downloadCsv(filename, rows) {
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function MetricCard({ title, value, tone = "default" }) {
  const tones = {
    default: "border-slate-200",
    pending: "border-amber-100 bg-amber-50/60",
    ordered: "border-sky-100 bg-sky-50/60",
    received: "border-emerald-100 bg-emerald-50/60",
    value: "border-teal-100 bg-teal-50/60",
  };
  return (
    <div className={`rounded-2xl border bg-white px-4 py-3 shadow-sm transition-colors ${tones[tone] || tones.default}`}>
      <p className="text-[11px] font-medium text-slate-500">{title}</p>
      <p className="mt-1 text-xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

const STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "ordered", label: "Ordered" },
  { id: "received", label: "Received" },
];

const ReorderRow = memo(function ReorderRow({ row, idx, onSave, onDelete, isSaving }) {
  const [qty, setQty] = useState(row.order_qty);
  const [status, setStatus] = useState(row.status);
  const [note, setNote] = useState(row.note);

  useEffect(() => {
    setQty(row.order_qty);
    setStatus(row.status);
    setNote(row.note);
  }, [row.order_qty, row.status, row.note]);

  const stockTone = row.stock <= row.reorder_level ? "bg-red-50 text-red-700 border-red-100" : "bg-slate-50 text-slate-700 border-slate-100";
  const isEdited = String(qty) !== String(row.order_qty) || status !== row.status || note !== row.note;

  return (
    <tr className="text-[12px] text-slate-700 transition hover:bg-slate-50/60">
      <td className="px-3 py-2 text-center text-slate-400">{idx + 1}</td>
      <td className="px-3 py-2">
        <div className="flex flex-col">
          <div className="truncate font-medium text-slate-900">{row.item_name}</div>
          {row.is_suggestion && (
            <span className="mt-0.5 inline-flex w-fit items-center rounded-full border border-amber-100 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
              Suggested
            </span>
          )}
        </div>
      </td>
      <td className="px-3 py-2 text-slate-600">
        <span className="inline-flex items-center rounded-full border border-slate-100 bg-slate-50 px-2 py-0.5 text-[11px] font-medium">
          {row.category_name}
        </span>
      </td>
      <td className="px-3 py-2">
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stockTone}`}>
          {row.stock}
          <span className="text-[10px] font-medium text-slate-500">{row.unit}</span>
        </span>
      </td>
      <td className="px-3 py-2 text-center text-slate-600">{row.reorder_level}</td>
      <td className="px-3 py-2 text-center">
        <input
          type="number"
          min="0"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className="h-7 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-[11px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
        />
      </td>
      <td className="px-3 py-2 text-center">
        <div className="relative inline-flex items-center justify-center">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-7 rounded-full border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
          >
            <option value="pending">Pending</option>
            <option value="ordered">Ordered</option>
            <option value="received">Received</option>
          </select>
          <span className="pointer-events-none absolute right-2 text-slate-400">
            {status === "ordered" ? <StatusSpinner className="h-3.5 w-3.5 animate-spin text-sky-500" /> : null}
          </span>
        </div>
      </td>
      <td className="px-3 py-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add notes..."
          className="h-7 w-full rounded-lg border border-slate-200 bg-white px-2 text-[11px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
        />
      </td>
      <td className="px-3 py-2 text-center">
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => onSave(row, qty, status, note)}
            disabled={isSaving || !isEdited}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px] transition ${
              isEdited && !isSaving ? "text-emerald-600 hover:bg-emerald-50" : "text-slate-300"
            }`}
            title="Save changes"
          >
            {isSaving ? (
              <StatusSpinner className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setQty(row.order_qty);
              setStatus(row.status);
              setNote(row.note);
            }}
            disabled={isSaving || !isEdited}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px] transition ${
              isEdited && !isSaving ? "text-amber-500 hover:bg-amber-50" : "text-slate-300"
            }`}
            title="Reset row"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {row.original_id && (
            <button
              type="button"
              onClick={() => onDelete(row)}
              disabled={isSaving}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px] text-rose-500 transition hover:bg-rose-50"
              title="Delete reorder"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>
      </td>
    </tr>
  );
});

export default function ReOrderStock() {
  const [reorders, setReorders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [stats, setStats] = useState({ unique_items: 0, pending: 0, ordered: 0, received: 0, total_value: 0 });
  const [query, setQuery] = useState("");
  const [statusTab, setStatusTab] = useState("pending");

  function recomputeStats(sourceRows) {
    const enriched = sourceRows.map((r) => ({
      status: String(r.status ?? "").toLowerCase(),
      reorder_qty: Number(r.reorder_qty ?? 0) || 0,
      purchase_price: Number(r.purchase_price ?? 0) || 0,
    }));
    const unique_items = sourceRows.length;
    let pending = 0;
    let ordered = 0;
    let received = 0;
    let total_value = 0;

    enriched.forEach((r) => {
      if (r.status === "pending") pending += 1;
      if (r.status === "ordered") ordered += 1;
      if (r.status === "received") received += 1;
      total_value += r.reorder_qty * r.purchase_price;
    });

    setStats({ unique_items, pending, ordered, received, total_value });
  }

  // Fetches the FULL persisted list (no status param) and ALL suggestions
  // once. Status-tab filtering happens entirely client-side in
  // `filteredRows`, so there's a single source of truth per item instead of
  // re-fetching a differently-shaped subset on every tab click.
  async function fetchData() {
    setLoading(true);
    try {
      const [persistedRes, suggestionsRes] = await Promise.all([
        axiosClient.get("/reorders"),
        axiosClient.get("/reorders/suggestions"),
      ]);

      const persisted = toArray(persistedRes.data?.data ?? persistedRes.data).map((r) => ({
        id: r.id,
        item_id: r.item_id,
        item_name: r.item_name,
        barcode: r.barcode ?? "",
        category_id: r.category_id ?? null,
        category: r.category_name ?? r.category ?? "-",
        current_stock: Number(r.current_stock ?? r.stock ?? 0) || 0,
        reorder_level: Number(r.reorder_level ?? 0) || 0,
        unit: r.unit ?? "pcs",
        purchase_price: Number(r.purchase_price ?? 0) || 0,
        sale_price: Number(r.sale_price ?? 0) || 0,
        reorder_qty: r.reorder_qty,
        status: String(r.status || "").toLowerCase(),
        notes: r.notes ?? "",
        is_suggestion: false,
      }));

      // Items that already have a persisted reorder (in ANY status) should
      // never also show up as a "suggested" row — that's what was causing
      // the same item to appear twice in the list.
      const persistedItemIds = new Set(persisted.map((p) => String(p.item_id)));

      const suggestions = toArray(suggestionsRes.data?.data ?? suggestionsRes.data)
        .filter((item) => !persistedItemIds.has(String(item.item_id)))
        .map((item) => ({
          id: null,
          item_id: item.item_id,
          item_name: item.item_name,
          barcode: item.barcode ?? "",
          category_id: item.category_id ?? null,
          category: item.category_name ?? item.category ?? "-",
          current_stock: Number(item.stock) || 0,
          reorder_level: Number(item.reorder_level) || 0,
          unit: item.unit ?? "pcs",
          purchase_price: Number(item.purchase_price ?? 0) || 0,
          sale_price: Number(item.sale_price ?? 0) || 0,
          reorder_qty: Math.max((item.reorder_level || 0) * 2 - (item.stock || 0), 1),
          status: "pending",
          notes: "",
          is_suggestion: true,
        }));

      const merged = [...persisted, ...suggestions];
      setReorders(merged);
      recomputeStats(merged);

      if (suggestions.length > 0) {
        toast.warn(`${suggestions.length} item(s) are at or below reorder level.`);
      }
    } catch (err) {
      console.error("fetchData error:", err);
      toast.error("Failed to load reorder list.");
    } finally {
      setLoading(false);
      setLoadingStats(false);
    }
  }

  // Fetch once on mount. Tab switches no longer refetch — they just change
  // which rows `filteredRows` shows, since fetchData always loads the full set.
  useEffect(() => {
    fetchData();
  }, []);

  async function handleRowSave(row, newQty, newStatusRaw, newNotes) {
    const nQty = Number(newQty) || 0;
    if (nQty <= 0) {
      toast.error("Please enter a valid reorder quantity.");
      return;
    }

    setSavingId(row.key);
    try {
      if (row.is_suggestion) {
        await axiosClient.post("/reorders", {
          item_id: row.item_id,
          reorder_qty: nQty,
          notes: newNotes,
        });
        toast.success("Reorder created.");
      } else {
        await axiosClient.put(`/reorders/${row.original_id}`, { notes: newNotes });
        if (newStatusRaw !== row.status) {
          const endpoint =
            newStatusRaw === "ordered" ? "mark-ordered" : newStatusRaw === "received" ? "mark-received" : null;
          if (endpoint) {
            await axiosClient.patch(`/reorders/${row.original_id}/${endpoint}`);
          }
        }
        toast.success("Reorder updated.");
      }
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save changes.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(row) {
    if (!row.original_id) return;
    setSavingId(row.key);
    try {
      await axiosClient.delete(`/reorders/${row.original_id}`);
      toast.success("Reorder deleted.");
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Only Pending reorders can be deleted.");
    } finally {
      setSavingId(null);
    }
  }

  const enrichedRows = useMemo(() => {
    return reorders.map((r) => {
      const key = r.id ?? `sugg-${r.item_id}`;
      const stock = Number(r.current_stock ?? 0) || 0;
      const reorderLevel = Number(r.reorder_level ?? 0) || 0;
      const normalizedStatus = String(r.status ?? "").toLowerCase();
      return {
        key,
        original_id: r.id,
        item_id: r.item_id,
        item_name: r.item_name ?? "-",
        barcode: r.barcode ?? "",
        category_id: r.category_id,
        category_name: r.category ?? "-",
        stock,
        unit: r.unit ?? "pcs",
        reorder_level: reorderLevel,
        purchase_price: Number(r.purchase_price ?? 0) || 0,
        sale_price: Number(r.sale_price ?? 0) || 0,
        order_qty: Number(r.reorder_qty ?? 0) || 0,
        status: normalizedStatus,
        note: r.notes ?? "",
        is_suggestion: !!r.is_suggestion,
      };
    });
  }, [reorders]);

  // Exact-match search (case-insensitive), not substring — a query only
  // matches a row whose item name / category / barcode is exactly equal to
  // it. No match => filteredRows is simply empty, so the table shows the
  // "No rows match" empty state instead of any stale/partial data.
  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedRows.filter((r) => {
      const matchesQuery =
  !q ||
  r.item_name.trim().toLowerCase().includes(q) ||
  r.category_name.trim().toLowerCase().includes(q) ||
  r.barcode.trim().toLowerCase().includes(q);
      const matchesStatus = statusTab === "all" || r.status === statusTab;
      return matchesQuery && matchesStatus;
    });
  }, [enrichedRows, query, statusTab]);

  const counts = useMemo(() => {
    const c = { all: enrichedRows.length, pending: 0, ordered: 0, received: 0 };
    enrichedRows.forEach((r) => {
      if (r.status === "pending") c.pending += 1;
      if (r.status === "ordered") c.ordered += 1;
      if (r.status === "received") c.received += 1;
    });
    return c;
  }, [enrichedRows]);

  const totalValue = useMemo(() => {
    return enrichedRows.reduce((sum, r) => sum + r.order_qty * r.purchase_price, 0);
  }, [enrichedRows]);

  function exportCsv() {
    const rows = [
      ["Item", "Category", "Stock", "Reorder Level", "Order Qty", "Status", "Note"],
      ...filteredRows.map((r) => [r.item_name, r.category_name, r.stock, r.reorder_level, r.order_qty, r.status, r.note]),
    ];
    downloadCsv("reorder-management.csv", rows);
  }

  return (
    <PageShell title="Reorder Management" description="Reorders are auto-created when stock ≤ reorder level." accent="teal">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-500">Manage reorder quantities and statuses for low-stock items.</p>
          </div>
          <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#149490]"
              title="Export CSV"
            >
              <DownloadIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#149490]"
              title="Print"
            >
              <PrinterIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setLoadingStats(true);
                fetchData();
              }}
              className="inline-flex h-8 items-center justify-center rounded-full border border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#149490]"
              title="Refresh"
            >
              <MdRefresh className="mr-1 h-4 w-4" /> Refresh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard title="Active items" value={loadingStats ? "…" : stats?.unique_items ?? 0} tone="default" />
          <MetricCard title="Pending" value={loadingStats ? "…" : stats?.pending ?? 0} tone="pending" />
          <MetricCard title="Ordered" value={loadingStats ? "…" : stats?.ordered ?? 0} tone="ordered" />
          <MetricCard title="Received" value={loadingStats ? "…" : stats?.received ?? 0} tone="received" />
          <MetricCard title="Total value" value={loadingStats ? "…" : `PKR ${(stats?.total_value ?? totalValue).toLocaleString()}`} tone="value" />
        </div>

        <Card className="border-l-[6px] border-l-[#1ec2bc]">
          <SectionHeader
            title="Reorder list"
            description="Search, update order quantities, and manage statuses."
            icon={<ReorderIcon className="h-5 w-5" />}
            action={
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex rounded-full border border-slate-200 bg-slate-50 p-1">
                  {STATUS_TABS.map((t) => {
                    const active = statusTab === t.id;
                    const count = t.id === "all" ? counts.all : t.id === "pending" ? counts.pending : t.id === "ordered" ? counts.ordered : counts.received;
                    const label = t.id === "all" ? t.label : `${t.label} ${count}`;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setStatusTab(t.id)}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                          active ? "bg-white text-[#149490] shadow-sm" : "text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <MdSearch className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search item, category or barcode"
                    className="h-8 w-64 rounded-full border border-slate-200 bg-slate-50 pl-8 pr-3 text-[12px] text-slate-700 outline-none transition focus:border-[#1ec2bc] focus:bg-white focus:ring-2 focus:ring-[#1ec2bc]/20"
                  />
                </div>
              </div>
            }
          />

          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full table-fixed divide-y divide-slate-50 text-left">
              <thead className="bg-slate-50/80">
                <tr className="text-[11px] font-medium text-slate-400">
                  <th className="w-[32px] px-3 py-3 text-center">#</th>
                  <th className="px-3 py-3">Item</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="w-[90px] px-3 py-3">Stock</th>
                  <th className="w-[80px] px-3 py-3 text-center">Reorder level</th>
                  <th className="w-[90px] px-3 py-3 text-center">Order qty</th>
                  <th className="w-[100px] px-3 py-3 text-center">Status</th>
                  <th className="px-3 py-3">Notes</th>
                  <th className="w-[80px] px-3 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-4">
                      <TableState message="Loading reorder list..." />
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-4">
                      <TableState message="No rows match the current filters." />
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((r, idx) => (
                    <ReorderRow
                      key={r.key}
                      row={r}
                      idx={idx}
                      onSave={handleRowSave}
                      onDelete={handleDelete}
                      isSaving={savingId === r.key}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
