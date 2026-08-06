import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ActionButton,
  Card,
  Field,
  PageShell,
  SectionHeader,
  TableState,
  StatusChip,
} from "../../components/layout/PageShell.jsx";
import { MdAdd, MdRemove, MdHistory, MdSwapHoriz, MdArrowForward } from "react-icons/md";
import axiosClient from "../../api/axiosClient";
import { toast } from "react-toastify";

const PRIMARY = "#1ec2bc";

function SectionCard({ title, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition-colors">
      <div className="mb-2 flex items-center gap-2 rounded-md border border-[#1ec2bc]/20 bg-[#1ec2bc]/5 px-2 py-1">
        <span className="h-3 w-1 rounded-full bg-[#1ec2bc]" />
        <h3 className="text-[12px] font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function createEmptyRow() {
  return {
    id: Date.now() + Math.random(),
    item_id: "",
    quantity: 1,
    current_stock: 0,
  };
}

function PageTitle() {
  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">Stock transfer / movement</h1>
      <p className="text-sm text-slate-500">Internal inventory transfer between branches or warehouses.</p>
    </div>
  );
}

export default function StockTransfer() {
  const [units, setUnits] = useState([]);
  const [items, setItems] = useState([]);
  const [transfers, setTransfers] = useState([]);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [editId, setEditId] = useState(null);
  const [fromUnitId, setFromUnitId] = useState("");
  const [toUnitId, setToUnitId] = useState("");
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split("T")[0]);
  const [referenceNo, setReferenceNo] = useState("");
  const [transferItems, setTransferItems] = useState([createEmptyRow()]);

  const inputCls =
    "h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20";

  useEffect(() => {
    fetchUnits();
    fetchTransfers();
  }, []);

  useEffect(() => {
    if (!fromUnitId) {
      setItems([]);
      return;
    }
    fetchItemsForUnit(fromUnitId);
  }, [fromUnitId]);

  // Once the item list for the (possibly newly-selected-during-edit) source
  // unit loads, backfill current_stock on any rows that already reference
  // one of those items — handleEdit sets item_id/quantity before this list
  // exists, so current_stock would otherwise stay 0.
  useEffect(() => {
    if (!items.length) return;
    setTransferItems((prev) =>
      prev.map((row) => {
        if (!row.item_id) return row;
        const match = items.find((i) => String(i.id) === String(row.item_id));
        return match ? { ...row, current_stock: match.current_stock } : row;
      })
    );
  }, [items]);

  async function fetchItemsForUnit(businessUnitId) {
    try {
      const [itemsRes, stockRes] = await Promise.all([
        axiosClient.get("/items", { params: { limit: 500 } }),
        axiosClient.get(`/opening-stocks/item-stock/${businessUnitId}`),
      ]);

      const allItems = itemsRes.data.data ?? [];
      const stockRows = stockRes.data.data ?? [];
      const stockByItemId = new Map(stockRows.map((r) => [r.item_id, Number(r.stock) || 0]));

      setItems(
        allItems.map((i) => ({
          id: i.id,
          item_name: i.item_name,
          current_stock: stockByItemId.get(i.id) || 0,
        }))
      );
    } catch {
      toast.error("Failed to load items for selected unit.");
    }
  }

  async function fetchUnits() {
    try {
      const res = await axiosClient.get("/business-units");
      setUnits(res.data.data ?? []);
    } catch {
      toast.error("Failed to load business units.");
    }
  }

  async function fetchTransfers() {
    setLoading(true);
    try {
      const res = await axiosClient.get("/stock-transfers");
      setTransfers(res.data.data ?? []);
    } catch {
      toast.error("Failed to load transfer history.");
    } finally {
      setLoading(false);
    }
  }

  const addRow = () => setTransferItems((prev) => [...prev, createEmptyRow()]);

  const removeRow = (id) => {
    if (transferItems.length > 1) {
      setTransferItems((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const updateRow = (id, field, value) => {
    setTransferItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const newRow = { ...row, [field]: value };
        if (field === "item_id" && value) {
          const selectedItem = items.find((i) => String(i.id) === String(value));
          newRow.current_stock = selectedItem?.current_stock || 0;
        }
        return newRow;
      })
    );
  };

  async function handleSubmit(e) {
    e.preventDefault();

    if (!fromUnitId || !toUnitId || fromUnitId === toUnitId) {
      toast.error("Please select different Source and Destination units.");
      return;
    }

    const validItems = transferItems.filter((r) => r.item_id && Number(r.quantity) > 0);
    if (validItems.length === 0) {
      toast.error("Add at least one item.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        from_unit_id: fromUnitId,
        to_unit_id: toUnitId,
        transfer_date: transferDate,
        reference_no: referenceNo || undefined,
        items: validItems.map((r) => ({
          item_id: Number(r.item_id),
          quantity: Number(r.quantity),
        })),
      };

      if (editId) {
        // NOTE: backend PUT /stock-transfers/:id must reverse the original
        // stock movement and re-apply the new item/quantity list inside a
        // transaction (same pattern needed for the sale-returns edit fix) —
        // otherwise stock at source/destination units will drift.
        await axiosClient.put(`/stock-transfers/${editId}`, payload);
        toast.success("Stock transfer updated successfully.");
      } else {
        await axiosClient.post("/stock-transfers", payload);
        toast.success("Stock transfer posted successfully.");
      }

      resetForm();
      await fetchTransfers();
    } catch (err) {
      const insufficient = err.response?.data?.data;
      if (Array.isArray(insufficient) && insufficient.length) {
        toast.error(
          `Insufficient stock: ${insufficient.map((i) => `${i.item_name} (avail: ${i.available})`).join(", ")}`
        );
      } else {
        toast.error(err.response?.data?.message || "Failed to save transfer.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEdit(trf) {
    if (trf.status === "POSTED") {
      toast.error("Posted transfers can't be edited. Reverse it first if a correction is needed.");
      return;
    }

    try {
      const res = await axiosClient.get(`/stock-transfers/${trf.id}`);
      const full = res.data?.data ?? res.data ?? trf;

      setEditId(full.id);
      setFromUnitId(String(full.from_unit_id ?? ""));
      setToUnitId(String(full.to_unit_id ?? ""));
      setTransferDate(full.transfer_date ? String(full.transfer_date).split("T")[0] : new Date().toISOString().split("T")[0]);
      setReferenceNo(full.reference_no ?? "");

      const rows = (full.items ?? []).map((it) => ({
        id: Date.now() + Math.random(),
        item_id: String(it.item_id ?? ""),
        quantity: Number(it.quantity ?? 0),
        current_stock: 0, // backfilled by the items-load effect above
      }));
      setTransferItems(rows.length ? rows : [createEmptyRow()]);
    } catch {
      toast.error("Failed to load transfer details.");
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(trf) {
    if (trf.status === "POSTED") {
      toast.error("Posted transfers can't be deleted. Reverse it first if a correction is needed.");
      return;
    }

    const confirmed = window.confirm("Delete this stock transfer? This cannot be undone.");
    if (!confirmed) return;

    try {
      await axiosClient.delete(`/stock-transfers/${trf.id}`);
      toast.success("Transfer deleted.");
      if (editId === trf.id) resetForm();
      await fetchTransfers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete transfer.");
    }
  }

  const resetForm = () => {
    setEditId(null);
    setFromUnitId("");
    setToUnitId("");
    setTransferDate(new Date().toISOString().split("T")[0]);
    setReferenceNo("");
    setTransferItems([createEmptyRow()]);
  };

  return (
    <PageShell
      title="Stock Transfer"
      description="Internal inventory transfer between branches or warehouses."
      onRefresh={() => fetchTransfers()}
      refreshing={loading}
    >
      <div className="space-y-4">
        <PageTitle />

        <Card className="mx-auto max-w-4xl border-l-[6px] border-l-[#1ec2bc] p-3.5">
          <SectionHeader
            title={editId ? "Edit transfer order" : "Create transfer order"}
            description="Select units and items to move."
            icon={<MdSwapHoriz className="h-6 w-6 text-[#149490]" />}
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <SectionCard title="Transfer routing">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Source unit (from)" required>
                    <select value={fromUnitId} onChange={(e) => setFromUnitId(e.target.value)} className={inputCls}>
                      <option value="">Select location</option>
                      {units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.business_name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Destination unit (to)" required>
                    <select value={toUnitId} onChange={(e) => setToUnitId(e.target.value)} className={inputCls}>
                      <option value="">Select location</option>
                      {units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.business_name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </SectionCard>

              <SectionCard title="Reference details">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Transfer date">
                    <input
                      type="date"
                      value={transferDate}
                      onChange={(e) => setTransferDate(e.target.value)}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Reference / challan no">
                    <input
                      type="text"
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder="e.g. TR-1001"
                      className={inputCls}
                    />
                  </Field>
                </div>
              </SectionCard>
            </div>

            <SectionCard title="Item movement list">
              <div className="space-y-2 p-1">
                <div className="hidden grid-cols-[1fr_120px_120px_50px] gap-3 px-2 text-[10px] font-medium uppercase tracking-widest text-slate-400 sm:grid">
                  <div>Select item</div>
                  <div className="text-right">Available stock</div>
                  <div className="text-center">Transfer qty</div>
                  <div />
                </div>

                {transferItems.map((row) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 items-center gap-2 rounded-xl bg-slate-50/50 p-2 sm:grid-cols-[1fr_120px_120px_50px] sm:bg-transparent sm:p-0"
                  >
                    <select
                      value={row.item_id}
                      onChange={(e) => updateRow(row.id, "item_id", e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Search item...</option>
                      {items.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.item_name}
                        </option>
                      ))}
                    </select>
                    <div className="text-right text-[12px] font-semibold text-slate-500">{row.current_stock}</div>
                    <input
                      type="number"
                      min="1"
                      value={row.quantity}
                      onChange={(e) => updateRow(row.id, "quantity", e.target.value)}
                      className={`${inputCls} text-center font-semibold`}
                    />
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        className="text-rose-400 transition hover:text-rose-600"
                      >
                        <MdRemove className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addRow}
                  className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-[#149490] hover:underline"
                >
                  <MdAdd /> Add line item
                </button>
              </div>
            </SectionCard>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-w-[100px] items-center justify-center rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                {editId ? "Cancel edit" : "Clear form"}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-w-[140px] items-center justify-center gap-2 rounded-xl bg-[#1ec2bc] px-4 py-2 text-sm font-bold text-white shadow-sm shadow-[#1ec2bc]/20 transition hover:bg-[#18a29d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <MdSwapHoriz className="h-4 w-4" />
                {submitting ? "Saving..." : editId ? "Update transfer" : "Post transfer"}
              </button>
            </div>
          </form>
        </Card>

        <Card className="mx-auto max-w-4xl overflow-hidden p-0">
          <SectionHeader
            title="Movement registry"
            description="Log of all internal stock transfers."
            icon={<MdHistory className="h-6 w-6 text-[#149490]" />}
            action={
              <button
                type="button"
                onClick={fetchTransfers}
                className="inline-flex h-8 items-center justify-center rounded-full border border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#149490]"
              >
                Refresh
              </button>
            }
          />

          <div className="w-full overflow-x-auto transition-colors">
            <table className="min-w-full divide-y divide-slate-50 text-left">
              <thead className="bg-slate-50/60">
                <tr className="text-[11px] font-medium text-slate-400">
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">From unit</th>
                  <th className="px-5 py-3 text-center" />
                  <th className="px-5 py-3">To unit</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Items</th>
                  <th className="px-5 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-4">
                      <TableState message="Loading history..." />
                    </td>
                  </tr>
                ) : transfers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-4">
                      <TableState message="No transfers found. Use the form above to create one." />
                    </td>
                  </tr>
                ) : (
                  transfers.map((trf) => (
                    <motion.tr key={trf.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="group transition-colors hover:bg-slate-50/60">
                      <td className="px-5 py-4 text-[11px] font-mono font-medium text-slate-500">
                        #TR-{String(trf.id).slice(-4)}
                      </td>
                      <td className="px-5 py-4 text-[12px] font-medium text-slate-800">{trf.from_unit_name}</td>
                      <td className="px-2 py-4 text-center text-slate-300">
                        <MdArrowForward className="h-4 w-4" />
                      </td>
                      <td className="px-5 py-4 text-[12px] font-medium text-[#149490]">{trf.to_unit_name}</td>
                      <td className="px-5 py-4 text-[12px] text-slate-500">{trf.transfer_date}</td>
                      <td className="px-5 py-4 text-right text-[12px] font-semibold text-slate-700">{trf.total_items}</td>
                      <td className="px-5 py-4 text-center">
                        <StatusChip
                          label={trf.status === "POSTED" ? "POSTED" : "PENDING"}
                          tone={trf.status === "POSTED" ? "emerald" : "amber"}
                        />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2 opacity-80 transition-opacity group-hover:opacity-100">
                          <ActionButton label="Edit" tone="teal" onClick={() => handleEdit(trf)} />
                          <ActionButton label="Delete" tone="rose" onClick={() => handleDelete(trf)} />
                        </div>
                      </td>
                    </motion.tr>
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