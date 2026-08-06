import { useEffect, useMemo, useState } from "react";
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
} from "../../components/layout/PageShell.jsx";
import { MdRefresh } from "react-icons/md";
import { confirmAction } from "../../components/ui/ConfimDialog.jsx";
import {
  fetchExpenseVouchers,
  fetchExpenseHeadsForVoucher,
  createExpenseVoucher,
  updateExpenseVoucher,
  deleteExpenseVoucher,
  selectExpenseVouchers,
  selectExpenseVoucherHeads,
  selectExpenseVoucherStatus,
  selectExpenseVoucherSubmitStatus,
  selectExpenseVoucherError,
} from "../../features/expenseVoucher/expenseVoucherSlice";
import usePermissions from "../../hooks/usePermissions";
import {
  fetchBusinessUnits,
  selectBusinessUnits,
} from "../../features/businessUnit/businessUnitSlice";

const sectionStyles = {
  emerald: {
    accent: "bg-emerald-500",
    header: "border-emerald-100 bg-emerald-50/80",
  },
  teal: { accent: "bg-teal-500", header: "border-teal-100 bg-teal-50/80" },
  cyan: { accent: "bg-cyan-500", header: "border-cyan-100 bg-cyan-50/80" },
};

function SectionCard({ color, title, children }) {
  const style = sectionStyles[color] ?? sectionStyles.teal;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-2 shadow-sm transition-colors">
      <div
        className={`mb-2 flex items-center gap-2 rounded-md border px-2 py-1 ${style.header} dark:bg-teal-600 dark:border-teal-500/50 transition-colors`}
      >
        <span
          className={`h-3 w-1 rounded-full ${style.accent} dark:bg-white`}
        />
        <h3 className="text-[12px] font-bold text-slate-800 dark:text-white uppercase tracking-tight">
          {title}
        </h3>
      </div>
      <div className="p-1">{children}</div>
    </div>
  );
}
function SelectField({
  label,
  required = false,
  value,
  onChange,
  options,
  placeholder,
}) {
  return (
    <Field label={label} required={required}>
      <div className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-full appearance-none rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 pr-8 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50 dark:disabled:bg-slate-800/50 disabled:opacity-75 transition-colors"
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400 dark:text-slate-500 transition-colors">
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>
    </Field>
  );
}

function DocumentIcon({ className }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
      />
    </svg>
  );
}

function createEmptyForm() {
  return {
    date: new Date().toISOString().split("T")[0],
    expenseHeadId: "",
    businessUnitId: "",
    details: "",
    amount: "",
  };
}

export default function ExpenseVoucherPage() {
  const dispatch = useDispatch();

  const vouchers = useSelector(selectExpenseVouchers);
  const heads = useSelector(selectExpenseVoucherHeads);
  const status = useSelector(selectExpenseVoucherStatus);
  const submitStatus = useSelector(selectExpenseVoucherSubmitStatus);
  const error = useSelector(selectExpenseVoucherError);
  const businessUnits = useSelector(selectBusinessUnits);

  const { can } = usePermissions();
  const canRead = can("ACCESS.EXPENSE_VOUCHER.READ");
  const canCreate = can("ACCESS.EXPENSE_VOUCHER.CREATE");
  const canUpdate = can("ACCESS.EXPENSE_VOUCHER.UPDATE");
  const canDelete = can("ACCESS.EXPENSE_VOUCHER.DELETE");
  const canPrint = can("ACCESS.EXPENSE_VOUCHER.PRINT");

  const loadingVouchers = status === "loading";
  const submitting = submitStatus === "loading";

  const [form, setForm] = useState(createEmptyForm);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (!canRead) return;
    dispatch(fetchExpenseHeadsForVoucher());
    dispatch(fetchExpenseVouchers());
    dispatch(fetchBusinessUnits());
  }, [dispatch, canRead]);

  // Map of head id -> head name, since the voucher records only carry head_id.
  const headNameById = useMemo(() => {
    const map = new Map();
    heads.forEach((h) => map.set(String(h.id), h.head));
    return map;
  }, [heads]);

  function getHeadName(v) {
    return (
      v.head_name ||
      v.head?.name ||
      v.head?.head ||
      headNameById.get(String(v.head_id)) ||
      `Head #${v.head_id}`
    );
  }

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  function handleSubmit(event) {
    event.preventDefault();

    if (editId && !canUpdate) {
      toast.error("You don't have permission to update expense vouchers.");
      return;
    }
    if (!editId && !canCreate) {
      toast.error("You don't have permission to create expense vouchers.");
      return;
    }
    if (!form.expenseHeadId) {
      toast.error("Please select an Expense Head.");
      return;
    }

    if (!form.businessUnitId) {
      toast.error("Please select a Branch.");
      return;
    }

    if (!form.amount || isNaN(form.amount) || parseFloat(form.amount) <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }

    const payload = {
      voucher_date: form.date,
      head_id: Number(form.expenseHeadId),
      business_unit_id: Number(form.businessUnitId),
      details: form.details.trim(),
      amount: parseFloat(form.amount),
    };

    if (editId) {
      dispatch(updateExpenseVoucher({ id: editId, payload })).then((action) => {
        if (action.meta.requestStatus === "fulfilled") {
          toast.success("Voucher updated successfully.");
          resetForm();
          dispatch(fetchExpenseVouchers());
        }
      });
    } else {
      dispatch(createExpenseVoucher(payload)).then((action) => {
        if (action.meta.requestStatus === "fulfilled") {
          toast.success("Expense Voucher recorded successfully.");
          resetForm();
          dispatch(fetchExpenseVouchers());
        }
      });
    }
  }

  async function handleDelete(id) {
    if (!canDelete) {
      toast.error("You don't have permission to delete expense vouchers.");
      return;
    }

    const confirmed = await confirmAction({
      title: "Delete expense voucher",
      message:
        "This voucher will be removed from the system. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    dispatch(deleteExpenseVoucher(id)).then((action) => {
      if (action.meta.requestStatus === "fulfilled") {
        toast.success("Voucher deleted successfully.");
      }
    });
  }

  function handleEdit(v) {
    if (!canUpdate) {
      toast.error("You don't have permission to update expense vouchers.");
      return;
    }
    setEditId(v.id);
    setForm({
      date: v.voucher_date
        ? new Date(v.voucher_date).toISOString().split("T")[0]
        : "",
      expenseHeadId: v.head_id || "",
      businessUnitId: v.business_unit_id || "",
      details: v.details || "",
      amount: v.amount || "",
    });
    toast.dismiss();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditId(null);
    setForm(createEmptyForm());
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleRefresh() {
    if (!canRead) return;
    dispatch(fetchExpenseVouchers());
  }

  function handlePrint() {
    if (!canPrint) {
      toast.error("You don't have permission to print expense vouchers.");
      return;
    }
    window.print();
  }

  const inputCls =
    "h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors";

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-lg p-8 text-center">
          <h2 className="text-lg font-bold text-slate-800">
            Access Restricted
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            You don't have permission to view Expense Vouchers. Contact your
            administrator if you believe this is a mistake.
          </p>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Expense Vouchers
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Record operational costs against specific expense heads for
            accountability.
          </p>
        </div>

        {(canCreate || canUpdate) && (
          <Card className="mx-auto max-w-4xl border-l-[6px] border-l-teal-500 p-3.5 mb-6">
            <SectionHeader
              title={editId ? "Edit Voucher" : "Issue Voucher"}
              description="Log an expense entry to deduct from your accounts."
              icon={<DocumentIcon className="h-6 w-6" />}
            />

            <form onSubmit={handleSubmit} className="space-y-4">
              <SectionCard color="teal" title="Transaction Details">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Voucher Date" required>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => updateField("date", e.target.value)}
                      className={inputCls}
                    />
                  </Field>

                  <div className="sm:col-span-1 lg:col-span-2">
                    <SelectField
                      label="Expense Head"
                      required
                      value={form.expenseHeadId}
                      onChange={(v) => updateField("expenseHeadId", v)}
                      placeholder="Select Head..."
                      options={heads.map((h) => ({
                        value: h.id,
                        label: h.head,
                      }))}
                    />
                  </div>
                  <div className="sm:col-span-1 lg:col-span-1">
                    <SelectField
                      label="Branch"
                      required
                      value={form.businessUnitId}
                      onChange={(v) => updateField("businessUnitId", v)}
                      placeholder="Select Branch..."
                      options={businessUnits.map((bu) => ({
                        value: bu.id,
                        label:
                          bu.business_name ?? bu.title ?? bu.business_unit_name,
                      }))}
                    />
                  </div>

                  <Field
                    label="Description / Details"
                    className="sm:col-span-2 lg:col-span-2"
                  >
                    <textarea
                      rows={2}
                      value={form.details}
                      onChange={(e) => updateField("details", e.target.value)}
                      placeholder="Short description of the transaction"
                      className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>

                  <Field
                    label="Amount"
                    required
                    className="sm:col-span-2 lg:col-span-1"
                  >
                    <div className="relative">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={form.amount}
                        onChange={(e) => updateField("amount", e.target.value)}
                        placeholder="0.00"
                        className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 pr-12 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 transition-colors">
                        PKR
                      </span>
                    </div>
                  </Field>
                </div>
              </SectionCard>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex min-w-[100px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 transition hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-w-[120px] items-center justify-center rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 shadow-sm shadow-teal-100"
                >
                  {submitting ? "Saving..." : editId ? "Update" : "Save"}
                </button>
              </div>
            </form>
          </Card>
        )}

        <Card className="mx-auto max-w-4xl p-0 overflow-hidden">
          <SectionHeader
            title="Voucher Log"
            description={`${vouchers.length} vouchers recorded in system`}
            icon={<DocumentIcon className="h-6 w-6" />}
            action={
              <div className="p-4">
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <MdRefresh className="inline mr-1" /> Refresh
                </button>
              </div>
            }
          />

          {loadingVouchers ? (
            <TableState message="Loading vouchers..." />
          ) : vouchers.length === 0 ? (
            <TableState message="No vouchers recorded yet." />
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800 text-left transition-colors">
                <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-teal-400">
                    <th className="px-5 py-3 w-28">Date</th>
                    <th className="px-5 py-3">Expense Head</th>
                    <th className="px-5 py-3">Details</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900 transition-colors">
                  {vouchers.map((v) => (
                    <motion.tr
                      key={v.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="group transition-colors hover:bg-teal-50/30 dark:hover:bg-teal-900/10"
                    >
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-400 whitespace-nowrap text-[12px]">
                        {new Date(v.voucher_date).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 font-bold text-slate-800 dark:text-slate-200">
                        {getHeadName(v)}
                      </td>
                      <td className="px-5 py-4">
                        {v.details ? (
                          <div className="max-w-[200px] truncate text-[12px] text-slate-600 dark:text-slate-400">
                            {v.details}
                          </div>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="text-[13px] font-black text-rose-600 dark:text-rose-400">
                          PKR {parseFloat(v.amount).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {canUpdate && (
                            <ActionButton
                              label="Edit"
                              tone="teal"
                              onClick={() => handleEdit(v)}
                            />
                          )}
                          {canDelete && (
                            <ActionButton
                              label="Delete"
                              tone="rose"
                              onClick={() => handleDelete(v.id)}
                            />
                          )}
                          {canPrint && (
                            <ActionButton
                              label="Print"
                              tone="purple"
                              onClick={handlePrint}
                            />
                          )}
                          {!canUpdate && !canDelete && !canPrint && (
                            <span className="text-[10px] text-slate-300 italic">
                              No actions
                            </span>
                          )}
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
