import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ActionButton,
  Card,
  Field,
  PageShell,
  SectionHeader,
  TableState,
} from "../../components/layout/PageShell.jsx";
import {
  MdHistory,
  MdKeyboardReturn,
  MdRefresh,
  MdReceipt,
  MdPerson,
  MdPriceCheck,
  MdShoppingBag,
  MdBookOnline,
} from "react-icons/md";
import axiosClient from "../../api/axiosClient";
import { toast } from "react-toastify";

const PRIMARY = "#1ec2bc";

function SectionCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="mb-3 flex items-center gap-2 rounded-xl border border-[#1ec2bc]/20 bg-[#1ec2bc]/5 px-3 py-2">
        <span className="h-4 w-1 rounded-full bg-[#1ec2bc]" />
        <h3 className="text-[12px] font-semibold tracking-tight text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Tab({ active, onClick, icon, label, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[12px] font-semibold transition-all ${
        active ? "bg-[#1ec2bc] text-white shadow-md shadow-[#1ec2bc]/20" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
      }`}
    >
      {icon}
      {label}
      {count > 0 && (
        <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${active ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500"}`}>
          {count}
        </span>
      )}
    </button>
  );
}

export default function SalesReturnPage() {
  const [activeTab, setActiveTab] = useState("sale");
  const [saleInvoices, setSaleInvoices] = useState([]);
  const [bookingInvoices, setBookingInvoices] = useState([]);
  const [recentReturns, setRecentReturns] = useState([]);

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [returnItems, setReturnItems] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [loadingReturns, setLoadingReturns] = useState(false);
  const [loadingItems, setLoadingItems] = useState(false);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchSaleInvoices();
    fetchRecentReturns();
  }, []);

  async function fetchSaleInvoices() {
    try {
      const res = await axiosClient.get("/sales");
      setSaleInvoices(res.data.data ?? []);
    } catch {
      toast.error("Failed to load sale invoices.");
    }
  }

  async function fetchRecentReturns() {
    setLoadingReturns(true);
    try {
      const res = await axiosClient.get("/sale-returns");
      setRecentReturns(res.data.data ?? []);
    } catch {
      toast.error("Failed to load returns.");
    } finally {
      setLoadingReturns(false);
    }
  }

  function normalizeReturnItems(items, tabOverride) {
    const tab = tabOverride ?? activeTab;
    if (!items?.length) return [];
    return items.map((item, idx) => {
      const normalizedItem = {
        ...item,
        uniqueId: `${item.item_id || item.id}_${idx}_${Date.now()}`,
        returnQty: 0,
      };

      if (tab === "booking" && !item.total && item.price && item.qty) {
        normalizedItem.total = Number(item.price) * Number(item.qty);
      }

      if (normalizedItem.qty === undefined && item.qty) {
        normalizedItem.qty = Number(item.qty);
      } else if (normalizedItem.qty !== undefined) {
        normalizedItem.qty = Number(normalizedItem.qty);
      }

      if (!normalizedItem.price && item.price) {
        normalizedItem.price = Number(item.price);
      }

      return normalizedItem;
    });
  }

  async function handleInvoiceChange(e) {
    const invoiceId = e.target.value;
    const list = activeTab === "sale" ? saleInvoices : bookingInvoices;
    const summary = list.find((i) => String(i.id) === String(invoiceId));

    setDiscount(0);

    if (!invoiceId || !summary) {
      setSelectedInvoice(null);
      setReturnItems([]);
      return;
    }

    setSelectedInvoice(summary);
    setReturnItems([]);
    setLoadingItems(true);

    try {
      const endpoint = activeTab === "sale" ? `/sales/${invoiceId}` : `/bookings/${invoiceId}`;
      const res = await axiosClient.get(endpoint);
      const full = res.data?.data ?? res.data;
      setSelectedInvoice(full || summary);
      setReturnItems(normalizeReturnItems(full?.items));
    } catch {
      toast.error("Failed to load invoice items.");
      setReturnItems([]);
    } finally {
      setLoadingItems(false);
    }
  }

  function handleQtyChange(uniqueId, qty) {
    setReturnItems((prev) =>
      prev.map((item) => {
        if (item.uniqueId !== uniqueId) return item;
        const parsed = qty === "" ? 0 : Number(qty);
        const safe = isNaN(parsed) ? 0 : parsed;
        const maxQty = Number(item.qty || 0);
        return { ...item, returnQty: Math.min(Math.max(0, safe), maxQty) };
      })
    );
  }

  const grossReturnValue = useMemo(() => {
    return returnItems.reduce((sum, item) => {
      const rate = activeTab === "booking" ? Number(item.price || 0) : Number(item.unit_price || 0);
      return sum + Number(item.returnQty || 0) * rate;
    }, 0);
  }, [returnItems, activeTab]);

  const discountAmt = Math.min(parseFloat(discount) || 0, grossReturnValue);
  const netReturnValue = Math.max(0, grossReturnValue - discountAmt);

  const totalPaid = useMemo(() => {
    if (!selectedInvoice) return 0;
    return parseFloat(selectedInvoice.paid || selectedInvoice.paid_amount || 0);
  }, [selectedInvoice]);

  const invoicePayable = useMemo(() => {
    if (!selectedInvoice) return 0;
    return parseFloat(selectedInvoice.payable || selectedInvoice.total_amount || 0);
  }, [selectedInvoice]);

  const remainingBalance = useMemo(() => {
    return Math.max(0, invoicePayable - totalPaid - netReturnValue);
  }, [invoicePayable, totalPaid, netReturnValue]);

  async function handleSubmit(e) {
    e.preventDefault();

    const itemsToReturn = returnItems.filter((i) => i.returnQty > 0);
    if (!selectedInvoice) {
      toast.error("Please select an invoice.");
      return;
    }
    if (itemsToReturn.length === 0) {
      toast.error("Add at least one item to return.");
      return;
    }

    setSubmitting(true);

    const normalizedItems = itemsToReturn.map((item) => {
      let unitPrice;
      if (activeTab === "booking") {
        unitPrice = Number(item.price || 0);
      } else {
        unitPrice = Number(item.unit_price || 0);
      }
      return {
        item_id: item.item_id || item.id,
        qty: Number(item.returnQty),
        price: unitPrice,
      };
    });

    try {
      if (editId) {
        // NOTE: backend PUT /sale-returns/:id must accept items + discount
        // and re-validate/re-adjust stock accordingly. If the backend route
        // currently only accepts `reason`, this needs a matching backend fix
        // (see previous discussion) or these fields will be silently ignored.
        await axiosClient.put(`/sale-returns/${editId}`, {
          items: normalizedItems,
          discount: discountAmt,
          reason: "Sales return (updated)",
        });
        toast.success("Return updated.");
      } else {
        await axiosClient.post("/sale-returns", {
          sale_invoice_id: selectedInvoice.id,
          items: normalizedItems,
          discount: discountAmt,
          reason: "Sales return",
        });
        toast.success("Return recorded successfully.");
      }
      resetForm();
      await fetchRecentReturns();
    } catch (err) {
      const overLimit = err.response?.data?.data;
      if (Array.isArray(overLimit) && overLimit.length) {
        toast.error(`Exceeds returnable qty: ${overLimit.map((i) => `item ${i.item_id} (max ${i.ordered - i.already_returned})`).join(", ")}`);
      } else {
        toast.error(err.response?.data?.message || "Failed to save return.");
      }
    } finally {
      setSubmitting(false);
    }
  }

 async function handleEdit(record) {
  setLoadingItems(true);

  try {
    let full = record;
    try {
      const res = await axiosClient.get(`/sale-returns/${record.id}`);
      full = res.data?.data ?? res.data ?? record;
    } catch {
      full = record;
    }

    const recordType = full.booking_id ? "booking" : "sale";
    setActiveTab(recordType);

    const list = recordType === "sale" ? saleInvoices : bookingInvoices;
    const matchedInvoice = list.find((i) => String(i.id) === String(full.sale_invoice_id));

    setEditId(full.id);
    setDiscount(full.discount || 0);

    setSelectedInvoice(
      matchedInvoice || {
        id: full.sale_invoice_id,
        customer_name: full.customer_name,
        receipt_no: full.invoice_ref || full.receipt_no,
        paid: full.paid ?? 0,
        payable: full.payable ?? full.total_amount ?? 0,
      }
    );

    // 👇 Original invoice items fetch karo — inhi se "sold qty" aur unit_price/price aayega
    const invoiceEndpoint = recordType === "sale" ? `/sales/${full.sale_invoice_id}` : `/bookings/${full.sale_invoice_id}`;
    const invoiceRes = await axiosClient.get(invoiceEndpoint);
    const invoiceFull = invoiceRes.data?.data ?? invoiceRes.data;
    const originalItems = invoiceFull?.items || [];

    // Return record ke items se returnQty map banao (item_id → returned qty)
    const returnedQtyByItem = new Map(
      (full.items || []).map((it) => [String(it.item_id || it.id), Number(it.qty || 0)])
    );

    // Original invoice items ko base bana ke, unme se jo return hue hain unki returnQty bharo
    const merged = originalItems.map((item, idx) => ({
      ...item,
      uniqueId: `${item.item_id || item.id}_${idx}_${Date.now()}`,
      qty: Number(item.qty || 0), // ye asli sold qty hai
      returnQty: returnedQtyByItem.get(String(item.item_id || item.id)) || 0,
    }));

    setReturnItems(merged);
  } catch {
    toast.error("Failed to load return details.");
  } finally {
    setLoadingItems(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

  async function handleDelete(returnId) {
    const confirmed = window.confirm("Delete this sales return? This will reverse the stock restore.");
    if (!confirmed) return;

    try {
      await axiosClient.delete(`/sale-returns/${returnId}`);
      toast.success("Return deleted and stock reversed.");
      if (editId === returnId) resetForm();
      await fetchRecentReturns();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete return.");
    }
  }

  function resetForm() {
    setEditId(null);
    setSelectedInvoice(null);
    setReturnItems([]);
    setDiscount(0);
  }

  const invoiceList = activeTab === "sale" ? saleInvoices : bookingInvoices;

  return (
    <PageShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Sales return (credit note)</h1>
          <p className="text-sm text-slate-400">Process merchandise returns and adjust customer accounts.</p>
        </div>

        <Card className="border-l-[6px] border-l-[#1ec2bc] p-6 shadow-sm">
          <SectionHeader
            title={editId ? "Modify return entry" : "Process new return"}
            description="Select the source invoice and specify items to return."
            icon={<MdKeyboardReturn className="h-6 w-6 text-[#149490]" />}
          />

          <form onSubmit={handleSubmit}>
            <div className="mt-4 flex gap-2">
              <Tab
                active={activeTab === "sale"}
                onClick={() => {
                  setActiveTab("sale");
                  resetForm();
                }}
                icon={<MdShoppingBag className="h-4 w-4" />}
                label="Sale invoices"
                count={saleInvoices.length}
              />
              <Tab
                active={activeTab === "booking"}
                onClick={() => {
                  setActiveTab("booking");
                  resetForm();
                }}
                icon={<MdBookOnline className="h-4 w-4" />}
                label="Booking invoices"
                count={bookingInvoices.length}
              />
            </div>

            <div className="mt-4 space-y-4">
              <SectionCard title={activeTab === "sale" ? "Sale invoice reference" : "Booking invoice reference"}>
                <div className="mt-1 grid gap-4 lg:grid-cols-3">
                  <Field label="Select invoice" required className="lg:col-span-2">
                    <div className="relative">
                      <select
                        onChange={handleInvoiceChange}
                        value={selectedInvoice?.id || ""}
                        className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-[12px] font-semibold text-slate-700 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 disabled:bg-slate-50 disabled:text-slate-400"
                      >
                        <option value="">{activeTab === "sale" ? "Search receipt / invoice ID..." : "Search booking ID..."}</option>
                        {invoiceList.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {activeTab === "sale"
                              ? `${inv.receipt_no || `INV-${inv.id}`} — ${inv.customer_name || "Customer"}`
                              : `BKG-${inv.id} — ${inv.customer_name || inv.client_name || "Customer"}`}
                          </option>
                        ))}
                      </select>
                      <MdReceipt className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    </div>
                  </Field>

                  {selectedInvoice && (
                    <div className="flex flex-col justify-center rounded-xl border border-[#1ec2bc]/20 bg-[#1ec2bc]/5 px-4 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#149490]">Net credit</p>
                      <p className="font-mono text-lg font-semibold text-[#149490]">
                        PKR {netReturnValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  )}
                </div>
              </SectionCard>

              {selectedInvoice && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-100 bg-white text-slate-400">
                        <MdPerson className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Customer</p>
                        <p className="truncate text-[12px] font-semibold text-slate-700">
                          {selectedInvoice.customer_name || "Walking customer"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-100 bg-white text-slate-400">
                        <MdReceipt className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Invoice ref</p>
                        <p className="text-[12px] font-semibold text-slate-700">
                          {activeTab === "sale" ? selectedInvoice.receipt_no || `#${selectedInvoice.id}` : `BKG-${selectedInvoice.id}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-100 bg-white text-emerald-500">
                        <MdPriceCheck className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-500">Total paid</p>
                        <p className="font-mono text-[12px] font-semibold text-emerald-700">
                          PKR {totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                  </div>

                  <SectionCard title="Return items">
                    <div className="mt-1 overflow-hidden rounded-xl border border-slate-100">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Item</th>
                            <th className="px-4 py-3 text-right">Sold qty</th>
                            <th className="px-4 py-3 text-right">Unit rate</th>
                            <th className="px-4 py-3 text-center">Return qty</th>
                            <th className="px-4 py-3 text-right">Credit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 bg-white">
                          {loadingItems && (
                            <tr>
                              <td colSpan={5} className="px-4 py-6 text-center text-[12px] text-slate-400">
                                Loading items…
                              </td>
                            </tr>
                          )}
                          {!loadingItems && returnItems.length === 0 && (
                            <tr>
                              <td colSpan={5} className="px-4 py-6 text-center text-[12px] text-slate-400">
                                No items found on this invoice.
                              </td>
                            </tr>
                          )}
                          {!loadingItems &&
                            returnItems.map((item) => {
                              const soldQty = Number(item.qty || 0);
                              const rate = activeTab === "booking" ? Number(item.price || 0) : Number(item.unit_price || 0);
                              const credit = rate * Number(item.returnQty || 0);

                              return (
                                <tr key={item.uniqueId} className="transition hover:bg-slate-50/50">
                                  <td className="px-4 py-3 font-semibold text-slate-700">{item.item_name}</td>
                                  <td className="px-4 py-3 text-right text-slate-500">{soldQty}</td>
                                  <td className="px-4 py-3 text-right font-mono text-slate-600">
                                    PKR {rate.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <input
                                      type="number"
                                      min="0"
                                      max={soldQty}
                                      value={item.returnQty === 0 ? "" : item.returnQty}
                                      placeholder="0"
                                      onChange={(e) => handleQtyChange(item.uniqueId, e.target.value)}
                                      className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-center font-semibold text-[#149490] outline-none focus:border-[#1ec2bc] disabled:bg-slate-50 disabled:text-slate-400"
                                    />
                                  </td>
                                  <td className="px-4 py-3 text-right font-mono font-semibold text-[#149490]">
                                    {credit > 0 ? `PKR ${credit.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "—"}
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </SectionCard>

                  <SectionCard title="Return summary">
                    <div className="space-y-2 py-1 text-[13px]">
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Invoice payable</span>
                        <span className="font-mono font-semibold text-slate-700">
                          PKR {invoicePayable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Gross return value</span>
                        <span className="font-mono font-semibold text-slate-700">
                          PKR {grossReturnValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="flex-1 text-slate-500">Discount on return</span>
                        <div className="relative">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max={grossReturnValue}
                            value={discount}
                            onChange={(e) => setDiscount(e.target.value)}
                            className="h-8 w-36 rounded-lg border border-slate-300 bg-white px-3 text-right text-[12px] font-semibold outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                          />
                          <span className="pointer-events-none absolute right-2.5 top-1.5 text-[9px] font-bold uppercase text-slate-400">
                            PKR
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                        <span className="font-semibold text-slate-700">Net credit to customer</span>
                        <span className="font-mono text-xl font-semibold text-[#149490]">
                          PKR {netReturnValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-500">
                        <span>Remaining balance after return</span>
                        <span className="font-mono font-semibold text-rose-600">
                          PKR {remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </SectionCard>

                  <div className="flex justify-end gap-3 border-t border-slate-100 pt-2">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-xl px-6 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100"
                    >
                      {editId ? "Cancel edit" : "Discard"}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || loadingItems}
                      className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-xl bg-[#1ec2bc] px-8 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#1ec2bc]/20 transition hover:bg-[#18a29d] disabled:opacity-50"
                    >
                      {submitting ? "Recording..." : editId ? "Update credit note" : "Authorize return"}
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          </form>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeader
            title="Return registry"
            description="Archive of all processed merchandise returns."
            icon={<MdHistory className="h-6 w-6 text-[#149490]" />}
            action={
              <button
                type="button"
                onClick={fetchRecentReturns}
                className="inline-flex h-8 items-center justify-center rounded-full border border-slate-200 bg-white px-3 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#149490]"
              >
                <MdRefresh className="mr-1 h-4 w-4" /> Refresh
              </button>
            }
          />
          {loadingReturns ? (
            <TableState message="Loading returns..." />
          ) : recentReturns.length === 0 ? (
            <TableState message="No sales returns recorded. Use the form above to process one." />
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-50 text-left">
                <thead className="bg-slate-50/80">
                  <tr className="text-[11px] font-medium text-slate-400">
                    <th className="px-5 py-3">Return ID</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Invoice ref</th>
                    <th className="px-5 py-3 text-right">Discount</th>
                    <th className="px-5 py-3 text-right">Net credit</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 bg-white">
                  {recentReturns.map((record) => (
                    <motion.tr
                      key={record.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`group transition-colors hover:bg-slate-50/60 ${editId === record.id ? "bg-slate-50/80" : ""}`}
                    >
                      <td className="px-5 py-4 text-[11px] font-mono text-slate-500">#RTN-{String(record.id).padStart(4, "0")}</td>
                      <td className="px-5 py-4 text-[13px] font-semibold text-slate-800">{record.customer_name || "Walking customer"}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="text-[12px] font-semibold text-slate-600">
                            {record.invoice_ref || record.receipt_no || `#${record.sale_invoice_id}`}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {record.return_date ? new Date(record.return_date).toLocaleDateString() : "—"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right text-[12px] font-mono font-semibold text-amber-600">
                        {parseFloat(record.discount || 0) > 0 ? `PKR ${Number(record.discount).toLocaleString()}` : "—"}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-[13px] font-semibold text-[#149490]">
                        PKR {Number(record.total_amount || 0).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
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