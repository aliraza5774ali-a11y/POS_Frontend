import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  TableState,
  ActionButton,
} from "../../../components/layout/PageShell.jsx";
import { confirmAction } from "../../../components/ui/ConfimDialog.jsx";
import { MdLabel, MdRefresh, MdHistory, MdPrint } from "react-icons/md";
import {
  fetchExpiryTags,
  createExpiryTag,
  updateExpiryTag,
  deleteExpiryTag,
} from "../../../features/expiryTag/expiryTagSlice.js";
import usePermissions from "../../../hooks/usePermissions";

function SectionCard({ title, children }) {
  return (
    <div className="rounded-xl border border-teal-100 dark:border-teal-900/50 bg-teal-50/50 dark:bg-slate-900/50 p-2.5 shadow-sm transition-colors">
      <div className="mb-3 flex items-center gap-2.5 rounded-md border px-2.5 py-1.5 border-teal-100 bg-teal-50/80 dark:bg-teal-600 dark:border-teal-500/50 transition-colors">
        <span className="h-4 w-1 rounded-full bg-teal-500 dark:bg-white" />
        <h3 className="text-[12px] font-bold text-slate-800 dark:text-white uppercase tracking-tight">
          {title}
        </h3>
      </div>
      {children}
    </div>
  );
}

function formatDateForInput(dateStr) {
  if (!dateStr) return "";
  return dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
}

const emptyForm = {
  receipt_no: "",
  item_id: "",
  item_code: "",
  description: "",
  purchase_price: "",
  sale_price: "",
  manufacturer_date: "",
  expiry_date: "",
};

export default function ExpiryTagsPage() {
  const dispatch = useDispatch();
  const {
    items: expiryTags,
    status,
    actionStatus,
  } = useSelector((state) => state.expiryTags);

  const { can } = usePermissions();
const canRead = can("ACCESS.EXPIRY_TAGS.READ");
const canCreate = can("ACCESS.EXPIRY_TAGS.CREATE");
const canUpdate = can("ACCESS.EXPIRY_TAGS.UPDATE");
const canDelete = can("ACCESS.EXPIRY_TAGS.DELETE");
const canPrint = can("ACCESS.EXPIRY_TAGS.PRINT");
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);

  const loadingTags = status === "loading";
  const submitting = actionStatus === "loading";

  useEffect(() => {
    if (canRead) dispatch(fetchExpiryTags());
  }, [dispatch, canRead]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditId(null);
  }

  function handleEdit(tag) {
    if (!canUpdate) {
      toast.error("You don't have permission to update expiry tags.");
      return;
    }
    setEditId(tag.id);
    setForm({
      receipt_no: tag.receipt_no || "",
      item_id: tag.item_id || "",
      item_code: tag.item_code || "",
      description: tag.description || "",
      purchase_price: tag.purchase_price || "",
      sale_price: tag.sale_price || "",
      manufacturer_date: formatDateForInput(tag.manufacturer_date),
      expiry_date: formatDateForInput(tag.expiry_date),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!canDelete) {
      toast.error("You don't have permission to delete expiry tags.");
      return;
    }
    const confirmed = await confirmAction({
      title: "Delete expiry tag",
      message: "This expiry tag will be removed from the system. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    const result = await dispatch(deleteExpiryTag(id));
    if (deleteExpiryTag.fulfilled.match(result)) {
      toast.success("Expiry tag deleted successfully.");
      if (editId === id) resetForm();
    } else {
      toast.error(result.payload || "Failed to delete expiry tag.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (editId && !canUpdate) {
      toast.error("You don't have permission to update expiry tags.");
      return;
    }
    if (!editId && !canCreate) {
      toast.error("You don't have permission to create expiry tags.");
      return;
    }

    if (!form.receipt_no.trim() || !form.item_id || !form.expiry_date) {
      toast.error("Receipt No, Item, and Expiry Date are required.");
      return;
    }

    const payload = {
      receipt_no: form.receipt_no.trim(),
      item_id: form.item_id,
      item_code: form.item_code?.toString().trim(),
      description: form.description?.toString().trim(),
      purchase_price: Number(form.purchase_price) || 0,
      sale_price: Number(form.sale_price) || 0,
      manufacturer_date: form.manufacturer_date || null,
      expiry_date: form.expiry_date,
    };

    const action = editId
      ? updateExpiryTag({ id: editId, payload })
      : createExpiryTag(payload);

    const result = await dispatch(action);
    const isSuccess = editId
      ? updateExpiryTag.fulfilled.match(result)
      : createExpiryTag.fulfilled.match(result);

    if (isSuccess) {
      toast.success(editId ? "Expiry tag updated." : "Expiry tag saved.");
      resetForm();
    } else {
      toast.error(result.payload || "Failed to save expiry tag.");
    }
  }

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-lg p-8 text-center">
          <h2 className="text-lg font-bold text-slate-800">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-500">
            You don't have permission to view Expiry Tags. Contact your administrator
            if you believe this is a mistake.
          </p>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Expiry Date Tracking</h1>
          <p className="text-sm text-slate-500">
            Monitor batch manufacturer and expiry dates for inventory items.
          </p>
        </div>

        {(canCreate || canUpdate) && (
        <Card className="mx-auto max-w-5xl border-l-[6px] border-l-teal-500 p-6 mb-6">
          <SectionHeader
            title={editId ? "Modify Tracking Tag" : "New Tracking Tag"}
            description="Register manufacturer and expiry timeline for local stock batches."
            icon={<MdLabel className="h-6 w-6 text-teal-600" />}
          />

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <SectionCard title="Batch Identification">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Field label="Receipt Number" required>
                  <input
                    type="text"
                    value={form.receipt_no}
                    onChange={(e) => updateField("receipt_no", e.target.value)}
                    placeholder="GRN-2026-0001"
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                  />
                </Field>
                <Field label="Item ID" required>
                  <input
                    type="text"
                    value={form.item_id}
                    onChange={(e) => updateField("item_id", e.target.value)}
                    placeholder="Item ID"
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                  />
                </Field>
                <Field label="Item Code">
                  <input
                    type="text"
                    value={form.item_code}
                    onChange={(e) => updateField("item_code", e.target.value)}
                    placeholder="SKU / Barcode"
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] font-mono outline-none focus:border-teal-400"
                  />
                </Field>
                <Field label="Description">
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Item name - Batch info"
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] outline-none focus:border-teal-400"
                  />
                </Field>
              </div>
            </SectionCard>

            <SectionCard title="Financials & Timeline">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Field label="Purchase Cost">
                  <input
                    type="number"
                    value={form.purchase_price}
                    onChange={(e) => updateField("purchase_price", e.target.value)}
                    placeholder="0.00"
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-right font-bold focus:border-teal-400"
                  />
                </Field>
                <Field label="Target Sale Price">
                  <input
                    type="number"
                    value={form.sale_price}
                    onChange={(e) => updateField("sale_price", e.target.value)}
                    placeholder="0.00"
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-right font-bold focus:border-teal-400"
                  />
                </Field>
                <Field label="Manufacturing Date">
                  <input
                    type="date"
                    value={form.manufacturer_date}
                    onChange={(e) => updateField("manufacturer_date", e.target.value)}
                    className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] outline-none focus:border-teal-400"
                  />
                </Field>
                <Field label="Expiry Date" required>
                  <input
                    type="date"
                    value={form.expiry_date}
                    onChange={(e) => updateField("expiry_date", e.target.value)}
                    className="h-8 w-full rounded-md border border-teal-300 bg-teal-50 px-2.5 text-[12px] outline-none focus:ring-2 focus:ring-teal-100 font-bold"
                  />
                </Field>
              </div>
            </SectionCard>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl px-6 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-w-[160px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-8 py-2.5 text-sm font-bold text-white shadow-lg shadow-teal-100 hover:bg-teal-700 transition disabled:opacity-50"
              >
                <MdLabel /> {submitting ? "Syncing..." : editId ? "Update Tag" : "Create Tag"}
              </button>
            </div>
          </form>
        </Card>
        )}

        <Card className="mx-auto max-w-5xl p-0 overflow-hidden">
          <SectionHeader
            title="Registry of Tracking Tags"
            description={`${expiryTags.length} active batches detected in system.`}
            icon={<MdHistory className="h-6 w-6 text-teal-600" />}
            action={
              <div className="p-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => dispatch(fetchExpiryTags())}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <MdRefresh className="inline mr-1" /> Refresh
                </button>
                {canPrint && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <MdPrint className="inline mr-1" /> Print
                  </button>
                )}
              </div>
            }
          />

          {loadingTags ? (
            <TableState message="Syncing with inventory database..." />
          ) : expiryTags.length === 0 ? (
            <TableState message="No expiry tracking tags defined." />
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="min-width-full divide-y divide-slate-100 dark:divide-slate-800 text-left transition-colors">
                <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-4">Receipt/Batch</th>
                    <th className="px-5 py-4">Product Info</th>
                    <th className="px-5 py-4 text-right">Pricing</th>
                    <th className="px-5 py-4">Life Cycle</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900 transition-colors">
                  {expiryTags.map((t, idx) => {
                    const isExpired = t.expiry_date && new Date(t.expiry_date) < new Date();
                    return (
                      <motion.tr
                        key={t.id || idx}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className={`group transition-colors hover:bg-teal-50/20 ${editId === t.id ? "bg-teal-50/50" : ""}`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 text-[12px]">
                              {t.receipt_no || "No Receipt"}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono italic">
                              #TAG-{String(t.id).padStart(4, "0")}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700 text-[12px]">
                              {t.description || "Generic Item"}
                            </span>
                            <span className="text-[10px] font-bold text-teal-600 uppercase tracking-tighter">
                              {t.item_code || "-"}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex flex-col">
                            <span className="text-[12px] font-black text-slate-800">
                              PKR {Number(t.sale_price || 0).toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              Cost: {Number(t.purchase_price || 0).toLocaleString()}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col gap-1">
                            <span
                              className={`inline-flex w-fit px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${isExpired ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}
                            >
                              {isExpired ? "Expired" : "Valid"}
                            </span>
                            <span className="text-[10px] text-slate-500 font-bold whitespace-nowrap">
                              EXP: {t.expiry_date || "-"}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2 text-right">
                            {canUpdate && (
                              <ActionButton
                                label="Edit"
                                tone="teal"
                                onClick={() => handleEdit(t)}
                              />
                            )}
                            {canDelete && (
                              <ActionButton
                                label="Delete"
                                tone="rose"
                                onClick={() => handleDelete(t.id)}
                              />
                            )}
                            {!canUpdate && !canDelete && (
                              <span className="text-[10px] text-slate-300 italic">
                                No actions
                              </span>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </PageShell>
  );
}