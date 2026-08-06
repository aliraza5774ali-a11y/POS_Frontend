import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import { toast } from "react-toastify";
import {
  ActionButton,
  Card,
  Field,
  PageShell,
  SectionHeader,
  TableState,
} from "../../components/layout/PageShell.jsx";
import { MdHistory, MdKeyboardReturn, MdRefresh, MdBusiness, MdPriceCheck } from "react-icons/md";
import {
  fetchPurchases,
  fetchPurchaseById,
  clearActivePurchase,
} from "../../features/purchase/purchaseSlice";
import {
  fetchPurchaseReturns,
  createPurchaseReturn,
  updatePurchaseReturn,
  deletePurchaseReturn,
  clearError,
} from "../../features/purchaseReturn/purchaseReturnSlice";

const PRIMARY = "#1ec2bc";

function SectionCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition-colors">
      <div className="mb-3 flex items-center gap-2 rounded-xl border border-[#1ec2bc]/20 bg-[#1ec2bc]/5 px-3 py-2">
        <span className="h-4 w-1 rounded-full bg-[#1ec2bc]" />
        <h3 className="text-[12px] font-semibold uppercase tracking-tight text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export default function PurchaseReturnPage() {
  const dispatch = useDispatch();

  const { items: purchases, activePurchase, loading: purchaseLoading } = useSelector(
    (state) => state.purchases
  );
  const {
    items: recentReturns,
    loading: loadingReturns,
    saving: submitting,
    error,
  } = useSelector((state) => state.purchaseReturn);

  const [selectedPurchaseId, setSelectedPurchaseId] = useState("");
  const [returnItems, setReturnItems] = useState([]);
  const [reason, setReason] = useState("Purchase return");
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    dispatch(fetchPurchases({ order_status: "received", limit: 100 }));
    dispatch(fetchPurchaseReturns());
  }, [dispatch]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (selectedPurchaseId) {
      dispatch(fetchPurchaseById(selectedPurchaseId));
    } else {
      dispatch(clearActivePurchase());
      setReturnItems([]);
    }
  }, [selectedPurchaseId, dispatch]);

  useEffect(() => {
    if (activePurchase && String(activePurchase.id) === String(selectedPurchaseId)) {
      setReturnItems(
        (activePurchase.items || []).map((item) => ({
          item_id: item.item_id,
          item_name: item.item_name,
          orderedQty: Number(item.qty),
          purchase_price: Number(item.purchase_price),
          returnQty: 0,
        }))
      );
    }
  }, [activePurchase, selectedPurchaseId]);

  function fetchRecentReturns() {
    dispatch(fetchPurchaseReturns());
  }

  const handlePurchaseChange = (event) => {
    setEditId(null);
    setSelectedPurchaseId(event.target.value);
  };

  const handleQtyChange = (itemId, qty) => {
    setReturnItems((prev) =>
      prev.map((item) => {
        if (String(item.item_id) === String(itemId)) {
          const parsedQty = qty === "" ? 0 : Number(qty);
          const safeQty = Number.isNaN(parsedQty) ? 0 : parsedQty;
          return { ...item, returnQty: Math.min(Math.max(0, safeQty), item.orderedQty) };
        }
        return item;
      })
    );
  };

  const totalReturnValue = useMemo(() => {
    return returnItems.reduce((sum, item) => sum + Number(item.returnQty || 0) * Number(item.purchase_price || 0), 0);
  }, [returnItems]);

  const selectedPurchase = useMemo(
    () => purchases.find((p) => String(p.id) === String(selectedPurchaseId)) || null,
    [purchases, selectedPurchaseId]
  );

  function resetForm() {
    setEditId(null);
    setSelectedPurchaseId("");
    setReturnItems([]);
    setReason("Purchase return");
    dispatch(clearActivePurchase());
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const itemsToReturn = returnItems.filter((item) => Number(item.returnQty || 0) > 0);

    if (!selectedPurchaseId) {
      toast.error("Select a purchase first.");
      return;
    }
    if (itemsToReturn.length === 0) {
      toast.error("Add at least one item to return.");
      return;
    }

    const payload = {
      purchase_id: Number(selectedPurchaseId),
      reason,
      items: itemsToReturn.map((item) => ({
        item_id: item.item_id,
        qty: Number(item.returnQty),
        purchase_price: item.purchase_price,
      })),
    };

    const action = editId ? updatePurchaseReturn({ id: editId, payload }) : createPurchaseReturn(payload);
    const result = await dispatch(action);
    const isSuccess = editId
      ? updatePurchaseReturn.fulfilled.match(result)
      : createPurchaseReturn.fulfilled.match(result);

    if (isSuccess) {
      toast.success(editId ? "Purchase return updated." : "Purchase return recorded.");
      resetForm();
      dispatch(fetchPurchaseReturns());
    }
  }

  function handleEdit(record) {
    setEditId(record.id);
    setSelectedPurchaseId(String(record.purchase_id));
    setReason(record.reason || "Purchase return");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(returnId) {
    const confirmed = window.confirm("Delete this purchase return? This reverses the stock movement.");
    if (!confirmed) return;

    const result = await dispatch(deletePurchaseReturn(returnId));
    if (deletePurchaseReturn.fulfilled.match(result)) {
      toast.success("Purchase return deleted and stock reversed.");
      if (editId === returnId) resetForm();
    }
  }

  return (
    <PageShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Purchase Return (Debit Note)</h1>
          <p className="text-sm text-slate-400">Reverse supply acquisitions and adjust supplier ledger.</p>
        </div>

        <Card className="border-l-[6px] border-l-[#1ec2bc] p-6">
          <SectionHeader
            title={editId ? "Modify Return Entry" : "Process New Return"}
            description="Select the source acquisition to authorize merchandise returns."
            icon={<MdKeyboardReturn className="h-6 w-6 text-[#149490]" />}
          />

          <form onSubmit={handleSubmit}>
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <SectionCard title="Source Selection">
                  <div className="grid grid-cols-1 gap-4 p-1 sm:grid-cols-2">
                    <Field label="Purchase Reference" required>
                      <select
                        onChange={handlePurchaseChange}
                        value={selectedPurchaseId}
                        disabled={!!editId}
                        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-[12px] font-semibold text-slate-700 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 disabled:bg-slate-50"
                      >
                        <option value="">
                          {purchaseLoading ? "Loading purchases..." : "Select received purchase..."}
                        </option>
                        {purchases.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.invoice_no || `PUR-${p.id}`} - {p.supplier_name}
                          </option>
                        ))}
                      </select>
                    </Field>

                    {selectedPurchaseId && (
                      <div className="flex flex-col justify-center rounded-lg border border-[#1ec2bc]/20 bg-[#1ec2bc]/5 px-3 py-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#149490]">Debit Amount</p>
                        <p className="truncate font-mono text-sm font-black text-[#149490]">
                          PKR {totalReturnValue.toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                </SectionCard>
              </div>

              <SectionCard title="Entity Details">
                <div className="space-y-2 p-1">
                  <div className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-100 bg-white text-slate-400">
                      <MdBusiness className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase leading-none tracking-widest text-slate-400">Supplier</p>
                      <p className="truncate text-[11px] font-bold text-slate-700">{selectedPurchase?.supplier_name || "-"}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-100 bg-white text-slate-400">
                      <MdPriceCheck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase leading-none tracking-widest text-slate-400">Original Ref</p>
                      <p className="truncate text-[11px] font-bold text-slate-700">{selectedPurchase?.invoice_no || "-"}</p>
                    </div>
                  </div>

                  <Field label="Reason">
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                    />
                  </Field>
                </div>
              </SectionCard>
            </div>

            {selectedPurchaseId && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-4">
                <SectionCard title="Return Itemization">
                  {purchaseLoading ? (
                    <p className="p-4 text-center text-[12px] text-slate-400">Loading items...</p>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-100">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-4 py-2">Product Item</th>
                            <th className="px-4 py-2 text-right">Ordered Qty</th>
                            <th className="px-4 py-2 text-right">Purchase Rate</th>
                            <th className="px-4 py-2 text-center">Return Qty</th>
                            <th className="px-4 py-2 text-right">Amnt</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 bg-white">
                          {returnItems.map((item) => {
                            const returnTotal = item.purchase_price * Number(item.returnQty || 0);
                            return (
                              <tr key={item.item_id} className="transition-colors hover:bg-slate-50/50">
                                <td className="px-4 py-2 font-semibold text-slate-700">{item.item_name}</td>
                                <td className="px-4 py-2 text-right text-slate-500">{item.orderedQty}</td>
                                <td className="px-4 py-2 text-right font-mono">PKR {item.purchase_price.toLocaleString()}</td>
                                <td className="px-4 py-2 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    max={item.orderedQty}
                                    value={item.returnQty === 0 ? "" : item.returnQty}
                                    placeholder="0"
                                    disabled={!!editId}
                                    onChange={(e) => handleQtyChange(item.item_id, e.target.value)}
                                    className="h-8 w-16 rounded border border-slate-200 bg-white px-2 text-center font-bold text-[#149490] outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 disabled:bg-slate-50"
                                  />
                                </td>
                                <td className="px-4 py-2 text-right font-black text-[#149490]">
                                  PKR {returnTotal.toLocaleString()}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </SectionCard>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl px-5 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100"
                  >
                    Discard Changes
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl bg-[#1ec2bc] px-6 py-2 text-sm font-black text-white shadow-lg shadow-[#1ec2bc]/20 transition hover:bg-[#18a29d] disabled:opacity-50"
                  >
                    {submitting ? "Recording..." : editId ? "Update Debit Note" : "Authorize Return"}
                  </button>
                </div>
              </motion.div>
            )}
          </form>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeader
            title="Registry of Debit Notes"
            description="Archive of all processed supplier merchandise returns."
            icon={<MdHistory className="h-6 w-6 text-[#149490]" />}
            action={
              <div className="p-4">
                <button
                  type="button"
                  onClick={fetchRecentReturns}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
                >
                  <MdRefresh className="mr-1 inline" /> Refresh
                </button>
              </div>
            }
          />
          {loadingReturns ? (
            <TableState message="Searching registry archive..." />
          ) : recentReturns.length === 0 ? (
            <TableState message="No purchase returns recorded in system." />
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-left">
                <thead className="bg-slate-50/50">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-4">Return ID</th>
                    <th className="px-5 py-4">Supplier Entity</th>
                    <th className="px-5 py-4">Acquisition ID</th>
                    <th className="px-5 py-4">Total Return</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 bg-white">
                  {recentReturns.map((record) => (
                    <motion.tr
                      key={record.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`group transition-colors hover:bg-[#1ec2bc]/5 ${editId === record.id ? "bg-[#1ec2bc]/5" : ""}`}
                    >
                      <td className="px-5 py-4 font-mono text-[11px] text-slate-400">#DBT-{String(record.id).padStart(4, "0")}</td>
                      <td className="px-5 py-4 text-[13px] font-bold text-slate-800">{record.supplier_name || "-"}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="text-[12px] font-semibold text-slate-600">{record.invoice_no || record.purchase_id}</span>
                          <span className="text-[10px] text-slate-400">
                            {record.return_date ? new Date(record.return_date).toLocaleDateString() : "-"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-sm font-black text-[#149490]">
                        PKR {Number(record.total_amount || 0).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2 text-right">
                          <ActionButton label="Edit" onClick={() => handleEdit(record)} />
                          <ActionButton label="Delete" variant="danger" onClick={() => handleDelete(record.id)} />
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </PageShell>
  );
}