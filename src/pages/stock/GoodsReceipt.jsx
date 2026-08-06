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
  MdAdd,
  MdClose,
  MdRefresh,
  MdAssignmentTurnedIn,
  MdHistory,
  MdInventory,
} from "react-icons/md";
import Button from "../../components/ui/Button.jsx";
import { RowActions } from "../../components/ui/DataTable.jsx";
import usePermissions from "../../hooks/usePermissions";
import {
  fetchGoodsReceipts,
  fetchGoodsReceiptById,
  receiveGoodsReceipt,
  deleteGoodsReceipt,
  clearError,
  clearSelectedGRN,
} from "../../features/goodsReceipt/goodsReceiptSlice";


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

function GRNSelectInput({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full rounded-2xl border border-slate-300 bg-white px-3 text-[13px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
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

  const [showForm, setShowForm] = useState(false);
  const [selectedGrnId, setSelectedGrnId] = useState("");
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

  // Only pending/partial GRNs make sense to select for receiving
  const selectableReceipts = useMemo(
    () => goodsReceipts.filter((r) => r.status !== "received"),
    [goodsReceipts]
  );

  function handleSelectGrnFromDropdown(id) {
    setSelectedGrnId(id);
    if (id) {
      dispatch(fetchGoodsReceiptById(id));
    } else {
      dispatch(clearSelectedGRN());
    }
  }

  function handleSelectReceipt(receipt) {
    setSelectedGrnId(String(receipt.id));
    setShowForm(true);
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

  function openNewForm() {
    setSelectedGrnId("");
    setRemarks("");
    setReceivedQtyById({});
    dispatch(clearSelectedGRN());
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setSelectedGrnId("");
    dispatch(clearSelectedGRN());
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedGRN) {
      toast.error("Please select a purchase / GRN.");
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
      closeForm();
      dispatch(fetchGoodsReceipts());
    }
  }

  function handleDelete(id) {
    dispatch(deleteGoodsReceipt(id));
    if (selectedGRN?.id === id) closeForm();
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
        {/* Top bar: New GRN button */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Goods receipt workspace</h2>
            <p className="text-xs text-slate-400">Select a pending purchase to verify and receive stock.</p>
          </div>
          {!showForm && canCreate && (
            <Button variant="primary" onClick={openNewForm}>
              <MdAdd className="h-4 w-4" /> New GRN
            </Button>
          )}
        </div>

        {showForm && canCreate && (
          <Card className="border-l-[6px] border-l-[#1ec2bc] p-6 shadow-sm">
            <SectionHeader
              title="Inventory acceptance"
              description="Validate order accuracy and condition of received supplies."
              icon={<MdAssignmentTurnedIn className="h-6 w-6 text-[#149490]" />}
              action={
                <Button variant="secondary" onClick={closeForm}>
                  <MdClose className="h-4 w-4" /> Close
                </Button>
              }
            />

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <SectionCard title="Select purchase / GRN">
                <Field label="Pending purchase" required>
                  <GRNSelectInput
                    value={selectedGrnId}
                    onChange={handleSelectGrnFromDropdown}
                    placeholder="Choose a pending or partially received purchase..."
                    options={selectableReceipts.map((r) => ({
                      value: r.id,
                      label: `${r.grn_no || `GRN-${r.id}`} — ${r.invoice_no || "—"} — ${r.supplier_name || "—"}`,
                    }))}
                  />
                </Field>
              </SectionCard>

              {selectedGRN && (
                <>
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

                  <SectionCard title="Purchase & payment summary">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-4">
                      <InfoPill label="Ordered Qty" value={selectedGRN?.total_ordered_qty ?? "—"} />
                      <InfoPill label="Received Qty" value={selectedGRN?.total_received_qty ?? "—"} />
                      <InfoPill label="Outstanding Qty" value={selectedGRN?.total_outstanding_qty ?? "—"} />
                      <InfoPill
                        label="Sub-Total"
                        value={
                          selectedGRN?.sub_total != null
                            ? `PKR ${Number(selectedGRN.sub_total).toLocaleString()}`
                            : "—"
                        }
                      />
                      <InfoPill
                        label="Discount"
                        value={
                          selectedGRN?.discount_amount != null
                            ? `PKR ${Number(selectedGRN.discount_amount).toLocaleString()}`
                            : "—"
                        }
                      />
                      <InfoPill
                        label="Net Payable"
                        value={
                          selectedGRN?.payable != null
                            ? `PKR ${Number(selectedGRN.payable).toLocaleString()}`
                            : "—"
                        }
                      />
                      <InfoPill
                        label="Paid"
                        value={
                          selectedGRN?.paid != null
                            ? `PKR ${Number(selectedGRN.paid).toLocaleString()}`
                            : "—"
                        }
                      />
                      <InfoPill
                        label="Balance Due"
                        value={
                          selectedGRN?.balance_due != null
                            ? `PKR ${Number(selectedGRN.balance_due).toLocaleString()}`
                            : "—"
                        }
                      />
                    </div>
                  </SectionCard>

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
                                  <td className="px-4 py-3 text-[12px] font-medium text-slate-800">
                                    {item.item_name}
                                  </td>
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
                </>
              )}

              {!selectedGRN && (
                <p className="text-center text-[12px] text-slate-400">
                  Choose a pending purchase above to verify and confirm.
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <Button type="button" variant="secondary" onClick={closeForm}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={saving || !selectedGRN}>
                  <MdInventory className="h-4 w-4" />
                  {saving ? "Updating stock..." : "Confirm goods receipt"}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {!showForm && (
          <Card className="overflow-hidden p-0 shadow-sm">
            <SectionHeader
              title="Pending receipt verification"
              description="Acquisitions awaiting physical verification and stock entry."
              icon={<MdHistory className="h-6 w-6 text-[#149490]" />}
              action={
                <Button variant="secondary" onClick={fetchList}>
                  <MdRefresh className="h-4 w-4" /> Refresh
                </Button>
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
                      <th className="px-5 py-3 text-right">Ordered Qty</th>
                      <th className="px-5 py-3 text-right">Received Qty</th>
                      <th className="px-5 py-3 text-right">Outstanding Qty</th>
                      <th className="px-5 py-3 text-right">Payable</th>
                      <th className="px-5 py-3 text-right">Discount</th>
                      <th className="px-5 py-3 text-right">Paid</th>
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
                        className="group cursor-pointer transition-colors hover:bg-slate-50/60"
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
                        <td className="px-5 py-3 text-right text-[12px] font-semibold text-slate-700">
                          {receipt.total_ordered_qty ?? "—"}
                        </td>
                        <td className="px-5 py-3 text-right text-[12px] text-slate-500">
                          {receipt.total_received_qty ?? "—"}
                        </td>
                        <td className="px-5 py-3 text-right text-[12px] font-semibold text-amber-600">
                          {receipt.total_outstanding_qty ?? "—"}
                        </td>
                        <td className="px-5 py-3 text-right text-[12px] font-semibold text-slate-700">
                          {receipt.payable != null ? `PKR ${Number(receipt.payable).toLocaleString()}` : "—"}
                        </td>
                        <td className="px-5 py-3 text-right text-[12px] text-slate-500">
                          {receipt.discount_amount != null
                            ? `PKR ${Number(receipt.discount_amount).toLocaleString()}`
                            : "—"}
                        </td>
                        <td className="px-5 py-3 text-right text-[12px] font-semibold text-emerald-600">
                          {receipt.paid != null ? `PKR ${Number(receipt.paid).toLocaleString()}` : "—"}
                        </td>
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
                            <RowActions
                              onPrint={canPrint ? () => handlePrint(receipt) : undefined}
                              onDelete={canDelete ? () => handleDelete(receipt.id) : undefined}
                            />
                          </td>
                        )}
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
      </div>
    </PageShell>
  );
}