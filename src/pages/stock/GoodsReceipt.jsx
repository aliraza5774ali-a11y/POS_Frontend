import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";
import { toast } from "react-toastify";
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  TableState,
} from "../../components/layout/PageShell.jsx";
import {
  MdRefresh,
  MdReceipt,
  MdAssignmentTurnedIn,
  MdHistory,
  MdInventory,
  MdPrint,
} from "react-icons/md";
import usePermissions from "../../hooks/usePermissions";
import {
  fetchGoodsReceipts,
  fetchGoodsReceiptById,
  receiveGoodsReceipt,
  deleteGoodsReceipt,
  clearError,
  clearSelectedGRN,
} from "../../features/goodsReceipt/goodsReceiptSlice";

const PRIMARY = "#1ec2bc";

const sectionStyles = {
  teal: {
    accent: "bg-teal-600",
    header: "border-teal-100 bg-teal-50/70",
  },
};

function SectionCard({ title, children }) {
  const style = sectionStyles.teal;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition-colors">
      <div className={`mb-3 flex items-center gap-2 rounded-xl border px-3 py-2 ${style.header}`}>
        <span className={`h-4 w-1 rounded-full ${style.accent}`} />
        <h3 className="text-[12px] font-semibold tracking-tight text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function InfoPill({ label, value }) {
  return (
    <div>
      <span className="mb-1 block text-[11px] font-medium text-slate-500">{label}</span>
      <div className="flex h-10 w-full items-center rounded-2xl border border-slate-200 bg-slate-50 px-3 text-[13px] font-medium text-slate-700">
        {value ?? "—"}
      </div>
    </div>
  );
}

export default function GoodsReceiptNotePage() {
  const dispatch = useDispatch();
  const { can, canAny } = usePermissions();

  const canRead = can("ACCESS.GOODS_RECEIPT.READ");
  const canCreate = can("ACCESS.GOODS_RECEIPT.CREATE");
  const canDelete = can("ACCESS.GOODS_RECEIPT.DELETE");
  const canPrint = can("ACCESS.GOODS_RECEIPT.PRINT");
  const canShowActionsColumn = canAny(["ACCESS.GOODS_RECEIPT.DELETE", "ACCESS.GOODS_RECEIPT.PRINT"]);

  const { items: goodsReceipts, selectedGRN, loading, saving, error } = useSelector(
    (state) => state.goodsReceipt
  );

  const [remarks, setRemarks] = useState("");
  const [receivedQtyById, setReceivedQtyById] = useState({});

  useEffect(() => {
    if (canRead) dispatch(fetchGoodsReceipts());
  }, [dispatch, canRead]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (selectedGRN?.expected_items) {
      const seeded = {};
      selectedGRN.expected_items.forEach((item) => {
        seeded[item.item_id] = item.outstanding_qty ?? "0";
      });
      setReceivedQtyById(seeded);
    }
    setRemarks(selectedGRN?.remarks ?? "");
  }, [selectedGRN]);

  function fetchList() {
    if (canRead) dispatch(fetchGoodsReceipts());
  }

  function handleSelectReceipt(receipt) {
    dispatch(fetchGoodsReceiptById(receipt.id));
  }

  function updateReceivedQty(itemId, value) {
    setReceivedQtyById((current) => ({ ...current, [itemId]: value }));
  }

  const grandTotal = useMemo(() => {
    if (!selectedGRN?.expected_items) return 0;
    return selectedGRN.expected_items.reduce((sum, item) => {
      const qty = Number(receivedQtyById[item.item_id]) || 0;
      const price = Number(item.purchase_price) || 0;
      return sum + qty * price;
    }, 0);
  }, [selectedGRN, receivedQtyById]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedGRN) {
      toast.error("Please select a Goods Receipt.");
      return;
    }

    const items = selectedGRN.expected_items
      .map((item) => ({
        purchase_item_id: item.purchase_item_id,
        received_qty: Number(receivedQtyById[item.item_id]) || 0,
      }))
      .filter((row) => row.received_qty > 0);

    if (items.length === 0) {
      toast.error("Enter at least one received quantity.");
      return;
    }

    const result = await dispatch(
      receiveGoodsReceipt({
        id: selectedGRN.id,
        payload: { remarks, items },
      })
    );

    if (receiveGoodsReceipt.fulfilled.match(result)) {
      toast.success("Goods receipt confirmed successfully.");
      resetForm();
      dispatch(fetchGoodsReceipts());
    }
  }

  function resetForm() {
    setRemarks("");
    setReceivedQtyById({});
    dispatch(clearSelectedGRN());
  }

  function handleDelete(id) {
    dispatch(deleteGoodsReceipt(id));
    if (selectedGRN?.id === id) resetForm();
  }

  function handlePrint() {
    window.print();
  }

  if (!canRead) {
    return (
      <PageShell title="Goods Receipt Note" description="Inventory acceptance and GRN confirmation." accent="teal">
        <div className="flex min-h-[50vh] w-full items-center justify-center text-sm text-slate-400">
          You don't have permission to view this page.
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Goods Receipt Note" description="Acknowledge arrivals and update stock levels against orders." accent="teal">
      <div className="space-y-6">
        {canCreate && (
          <Card className="border-l-[6px] border-l-[#1ec2bc] p-6 shadow-sm">
            <SectionHeader
              title="Inventory acceptance"
              description="Validate order accuracy and condition of received supplies."
              icon={<MdAssignmentTurnedIn className="h-6 w-6 text-[#149490]" />}
            />

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <SectionCard title="Acceptance protocol">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <InfoPill label="Invoice number" value={selectedGRN?.invoice_no} />
                  <InfoPill label="Supplier" value={selectedGRN?.supplier_name} />
                  <InfoPill label="GRN number" value={selectedGRN?.grn_no} />
                  <InfoPill label="GRN date" value={selectedGRN?.grn_date} />
                  <InfoPill
                    label="Status"
                    value={
                      selectedGRN?.status
                        ? selectedGRN.status.charAt(0).toUpperCase() + selectedGRN.status.slice(1)
                        : "—"
                    }
                  />

                  <Field label="Condition / remarks" className="col-span-1 md:col-span-2 lg:col-span-4">
                    <textarea
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Provide detailed notes regarding the physical condition, batch expiration, damage reports, or any special handling instructions..."
                      className="h-24 w-full rounded-2xl border border-slate-300 bg-white p-3 text-[13px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                    />
                  </Field>
                </div>
              </SectionCard>

              {selectedGRN ? (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <SectionCard title="Itemized orders for verification">
                    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-slate-50 text-[11px] font-medium text-slate-400">
                          <tr>
                            <th className="px-4 py-3">Catalog item</th>
                            <th className="px-4 py-3 text-right">Ordered qty</th>
                            <th className="px-4 py-3 text-right">Already received</th>
                            <th className="px-4 py-3 text-right">Received qty</th>
                            <th className="px-4 py-3 text-right">Acq. rate</th>
                            <th className="px-4 py-3 text-right">Line total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 bg-white">
                          {selectedGRN.expected_items?.map((item) => {
                            const receivedQty = receivedQtyById[item.item_id] ?? "";
                            const lineTotal = (Number(receivedQty) || 0) * (Number(item.purchase_price) || 0);
                            return (
                              <tr key={item.purchase_item_id} className="transition hover:bg-slate-50/60">
                                <td className="px-4 py-3 text-[12px] font-medium text-slate-800">{item.item_name}</td>
                                <td className="px-4 py-3 text-right text-[12px] font-semibold text-slate-700">
                                  {item.ordered_qty}
                                </td>
                                <td className="px-4 py-3 text-right text-[12px] text-slate-500">
                                  {item.already_received_qty}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={receivedQty}
                                    onChange={(e) => updateReceivedQty(item.item_id, e.target.value)}
                                    className="h-8 w-24 rounded-lg border border-slate-300 bg-white px-2 text-right text-[12px] font-semibold text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                                  />
                                </td>
                                <td className="px-4 py-3 text-right text-[11px] font-mono text-slate-500">
                                  PKR {Number(item.purchase_price).toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-right text-[12px] font-semibold text-[#149490]">
                                  PKR {lineTotal.toLocaleString()}
                                </td>
                              </tr>
                            );
                          })}
                          <tr className="bg-slate-50/70">
                            <td colSpan="5" className="px-4 py-4 text-right text-[11px] font-medium text-slate-500">
                              Grand total valuation
                            </td>
                            <td className="px-4 py-4 text-right font-mono text-[13px] font-semibold text-[#149490]">
                              PKR {grandTotal.toLocaleString()}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </SectionCard>
                </motion.div>
              ) : (
                <p className="text-center text-[12px] text-slate-400">Select a goods receipt below to verify and confirm.</p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-2xl px-6 py-2.5 text-[13px] font-medium text-slate-500 transition hover:bg-slate-100"
                >
                  Clear form
                </button>
                <button
                  type="submit"
                  disabled={saving || !selectedGRN}
                  className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-2xl bg-[#1ec2bc] px-8 py-2.5 text-[13px] font-semibold text-white shadow-md transition hover:bg-[#18a29d] disabled:opacity-50"
                >
                  <MdInventory className="h-5 w-5" />
                  {saving ? "Updating stock..." : "Confirm goods receipt"}
                </button>
              </div>
            </form>
          </Card>
        )}

        <Card className="overflow-hidden p-0 shadow-sm">
          <SectionHeader
            title="Pending receipt verification"
            description="Acquisitions awaiting physical verification and stock entry."
            icon={<MdHistory className="h-6 w-6 text-[#149490]" />}
            action={
              <button
                type="button"
                onClick={fetchList}
                className="inline-flex h-8 items-center justify-center rounded-full border border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#149490]"
              >
                <MdRefresh className="mr-1 h-4 w-4" /> Refresh
              </button>
            }
          />
          {loading ? (
            <TableState message="Syncing with procurement database..." />
          ) : goodsReceipts.length === 0 ? (
            <TableState message="No pending goods receipts found." />
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-50 text-left">
                <thead className="bg-slate-50/80">
                  <tr className="text-[11px] font-medium text-slate-400">
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-5 py-3">Sourcing supplier</th>
                    <th className="px-5 py-3">GRN date</th>
                    <th className="px-5 py-3 text-right">Status</th>
                    {canShowActionsColumn && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 bg-white">
                  {goodsReceipts.map((receipt) => (
                    <motion.tr
                      key={receipt.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      onClick={() => handleSelectReceipt(receipt)}
                      className={`group cursor-pointer transition-colors hover:bg-slate-50/60 ${
                        selectedGRN?.id === receipt.id ? "bg-slate-50/80" : ""
                      }`}
                    >
                      <td className="px-5 py-3">
                        <div className="flex flex-col">
                          <span className="text-[12px] font-medium text-slate-800">
                            {receipt.grn_no || `GRN-${receipt.id}`}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">{receipt.invoice_no}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[13px] font-medium text-slate-800">
                        {receipt.supplier_name || "—"}
                      </td>
                      <td className="px-5 py-3 text-[12px] text-slate-500">{receipt.grn_date || "—"}</td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            receipt.status === "received"
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-amber-50 text-amber-600"
                          }`}
                        >
                          {receipt.status === "received" ? "Received" : "Pending"}
                        </span>
                      </td>
                      {canShowActionsColumn && (
                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end gap-2">
                            {canPrint && (
                              <button
                                onClick={() => handlePrint(receipt)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-[#1ec2bc]/5 hover:text-[#149490]"
                              >
                                <MdPrint className="inline h-3.5 w-3.5" /> Print
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDelete(receipt.id)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      )}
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