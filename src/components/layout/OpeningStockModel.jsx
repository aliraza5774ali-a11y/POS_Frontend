import { useMemo, useState } from "react";
import { MdAdd, MdClose, MdDeleteOutline } from "react-icons/md";

function emptyRow() {
  return {
    rowId: Date.now() + Math.random(),
    item_id: "",
    qty: "",
  };
}

function todayYMD() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function CreateOpeningStockModal({
  open,
  onClose,
  onSubmit,
  saving,
  businessUnits,
  items,
}) {
  const [stockDate, setStockDate] = useState(todayYMD());
  const [businessUnitId, setBusinessUnitId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [rows, setRows] = useState([emptyRow()]);
  const [formError, setFormError] = useState("");

  // Cost/sale value preview — uses the item catalog's existing purchase_price/
  // sale_price for display only. Nothing here is sent to the backend; it's
  // informational so the user can sanity-check quantities before saving.
  const itemsById = useMemo(() => new Map(items.map((i) => [String(i.id), i])), [items]);

  const grandQty = useMemo(
    () => rows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0),
    [rows]
  );
  const grandCostValue = useMemo(
    () =>
      rows.reduce((sum, r) => {
        const item = itemsById.get(String(r.item_id));
        const price = Number(item?.purchase_price) || 0;
        return sum + (Number(r.qty) || 0) * price;
      }, 0),
    [rows, itemsById]
  );

  if (!open) return null;

  function updateRow(rowId, field, value) {
    setRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, [field]: value } : r)));
  }

  function addRow() {
    setRows((prev) => [...prev, emptyRow()]);
  }

  function removeRow(rowId) {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.rowId !== rowId) : prev));
  }

  function resetAndClose() {
    setStockDate(todayYMD());
    setBusinessUnitId("");
    setRemarks("");
    setRows([emptyRow()]);
    setFormError("");
    onClose();
  }

  function validate() {
    if (!stockDate) return "Stock date is required.";
    if (!businessUnitId) return "Business unit is required.";

    const validRows = rows.filter((r) => r.item_id);
    if (validRows.length === 0) return "Add at least one item row.";

    for (const r of validRows) {
      if (!(Number(r.qty) > 0)) return "Quantity must be greater than zero for every item.";
    }
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const err = validate();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError("");

    // Payload shape matches exactly what the backend validates and stores —
    // business_unit_id, stock_date, remarks, items[].item_id, items[].qty.
    const payload = {
      business_unit_id: Number(businessUnitId),
      stock_date: stockDate,
      remarks: remarks.trim() || null,
      items: rows
        .filter((r) => r.item_id)
        .map((r) => ({
          item_id: Number(r.item_id),
          qty: Number(r.qty),
        })),
    };

    const ok = await onSubmit(payload);
    if (ok) resetAndClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">New Opening Stock</h2>
            <p className="text-xs text-slate-500">Set starting quantities for a business unit. This will set (not add to) the branch's stock for each item.</p>
          </div>
          <button onClick={resetAndClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <MdClose className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-500">Stock Date *</label>
                <input
                  type="date"
                  value={stockDate}
                  onChange={(e) => setStockDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-500">Business Unit *</label>
                <select
                  value={businessUnitId}
                  onChange={(e) => setBusinessUnitId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                >
                  <option value="">Select business unit</option>
                  {businessUnits.map((bu) => (
                    <option key={bu.id} value={bu.id}>{bu.business_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-500">Remarks</label>
                <input
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional note"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <h3 className="text-sm font-bold text-slate-800">Items</h3>
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <MdAdd className="h-3.5 w-3.5" /> Add Row
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                <div className="hidden grid-cols-[2fr_120px_36px] gap-2 px-4 py-2 text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:grid">
                  <span>Item</span>
                  <span>Opening Qty</span>
                  <span></span>
                </div>
                {rows.map((row) => (
                  <div
                    key={row.rowId}
                    className="grid grid-cols-1 gap-2 px-4 py-2.5 sm:grid-cols-[2fr_120px_36px] sm:items-center"
                  >
                    <select
                      value={row.item_id}
                      onChange={(e) => updateRow(row.rowId, "item_id", e.target.value)}
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs outline-none focus:border-indigo-400"
                    >
                      <option value="">Select item</option>
                      {items.map((i) => (
                        <option key={i.id} value={i.id}>{i.item_name}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={row.qty}
                      onChange={(e) => updateRow(row.rowId, "qty", e.target.value)}
                      placeholder="0"
                      className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs text-right outline-none focus:border-indigo-400"
                    />
                    <button
                      type="button"
                      onClick={() => removeRow(row.rowId)}
                      className="flex h-8 w-8 items-center justify-center justify-self-end rounded-md text-rose-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Remove row"
                    >
                      <MdDeleteOutline className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap justify-end gap-6 border-t border-slate-100 px-4 py-3 text-xs">
                <span className="text-slate-500">
                  Grand Qty: <span className="font-bold text-slate-800">{grandQty.toLocaleString()}</span>
                </span>
                <span className="text-slate-500">
                  Estimated Cost Value (from catalog purchase price):{" "}
                  <span className="font-bold text-slate-800">
                    Rs {grandCostValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Opening Stock"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}