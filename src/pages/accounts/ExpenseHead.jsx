import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  ActionButton,
} from "../../components/layout/PageShell.jsx";
import { MdRefresh, MdPrint } from "react-icons/md";
import { confirmAction } from "../../components/ui/ConfimDialog.jsx";
import {
  fetchExpenseHeads,
  createExpenseHead,
  updateExpenseHead,
  deleteExpenseHead,
  selectExpenseHeads,
  selectExpenseHeadMeta,
  selectExpenseHeadStatus,
  selectExpenseHeadSubmitStatus,
  selectExpenseHeadError,
} from "../../features/expenseHead/expenseHeadSlice";
import usePermissions from "../../hooks/usePermissions";

// Brand palette: primary teal, white secondary — matches ItemPage / Sales /
// PurchasePage. Semantic colors (emerald/rose) stay as-is since they carry
// meaning (active/inactive), not brand color.
const PRIMARY = "#1ec2bc";
const PRIMARY_HOVER = "#18a29d";

const SECTION_ACCENT = "bg-[#1ec2bc]";
const SECTION_HEADER_BG =
  "border-[#1ec2bc]/20 bg-[#1ec2bc]/5 dark:border-[#1ec2bc]/30 dark:bg-[#1ec2bc]/10";

function SectionCard({ title, children }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-2 shadow-sm transition-colors">
      <div className={`mb-2 flex items-center gap-2 rounded-md border px-2 py-1 ${SECTION_HEADER_BG}`}>
        <span className={`h-3 w-1 rounded-full ${SECTION_ACCENT}`} />
        <h3 className="text-[12px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-tight">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function GridIcon({ className }) {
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
        d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
      />
    </svg>
  );
}

function StatusBadge({ status }) {
  const isActive = status === "active";
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide ${
        isActive
          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      }`}
    >
      {status || "unknown"}
    </span>
  );
}

function createEmptyForm() {
  return {
    head: "",
    description: "",
    status: "active",
  };
}

export default function ExpenseHeadPage() {
  const dispatch = useDispatch();

  const expenseHeads = useSelector(selectExpenseHeads);
  const meta = useSelector(selectExpenseHeadMeta);
  const status = useSelector(selectExpenseHeadStatus);
  const submitStatus = useSelector(selectExpenseHeadSubmitStatus);
  const error = useSelector(selectExpenseHeadError);

  const { can } = usePermissions();
  const canRead = can("ACCESS.EXPENSE_HEAD.READ");
  const canCreate = can("ACCESS.EXPENSE_HEAD.CREATE");
  const canUpdate = can("ACCESS.EXPENSE_HEAD.UPDATE");
  const canDelete = can("ACCESS.EXPENSE_HEAD.DELETE");
  const canPrint = can("ACCESS.EXPENSE_HEAD.PRINT");

  const loading = status === "loading";
  const submitting = submitStatus === "loading";

  const [form, setForm] = useState(createEmptyForm);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (canRead) dispatch(fetchExpenseHeads({ page: 1, limit: 20 }));
  }, [dispatch, canRead]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  function handleSubmit(event) {
    event.preventDefault();

    if (editId && !canUpdate) {
      toast.error("You don't have permission to update expense heads.");
      return;
    }
    if (!editId && !canCreate) {
      toast.error("You don't have permission to create expense heads.");
      return;
    }

    if (!form.head.trim()) {
      toast.error("Expense head name is required.");
      return;
    }

    const payload = {
      head: form.head.trim(),
      description: form.description.trim(),
      status: form.status,
    };

    if (editId) {
      dispatch(updateExpenseHead({ id: editId, payload })).then((action) => {
        if (action.meta.requestStatus === "fulfilled") {
          toast.success("Expense Head updated successfully.");
          resetForm();
          dispatch(fetchExpenseHeads({ page: meta.page, limit: meta.limit }));
        }
      });
    } else {
      dispatch(createExpenseHead(payload)).then((action) => {
        if (action.meta.requestStatus === "fulfilled") {
          toast.success("Expense Head defined successfully.");
          resetForm();
          dispatch(fetchExpenseHeads({ page: meta.page, limit: meta.limit }));
        }
      });
    }
  }

  async function handleDelete(id) {
    if (!canDelete) {
      toast.error("You don't have permission to delete expense heads.");
      return;
    }

    const confirmed = await confirmAction({
      title: "Delete expense head",
      message: "This expense head will be removed from the system. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    dispatch(deleteExpenseHead(id)).then((action) => {
      if (action.meta.requestStatus === "fulfilled") {
        toast.success("Expense Head deleted successfully.");
      }
    });
  }

  function handleEdit(eh) {
    if (!canUpdate) {
      toast.error("You don't have permission to update expense heads.");
      return;
    }
    setEditId(eh.id);
    setForm({
      head: eh.head || "",
      description: eh.description || "",
      status: eh.status || "active",
    });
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
    dispatch(fetchExpenseHeads({ page: meta.page, limit: meta.limit }));
  }

  function handlePrint() {
    if (!canPrint) {
      toast.error("You don't have permission to print expense heads.");
      return;
    }
    window.print();
  }

  const inputCls =
    "h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20";

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-lg p-8 text-center">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            You don't have permission to view Expense Heads. Contact your administrator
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
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Expense Heads
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Define distinct expense categories or heads for financial tracking.
          </p>
        </div>

        {(canCreate || canUpdate) && (
        <Card className="mx-auto max-w-4xl border-l-[6px] border-l-[#1ec2bc] p-3.5 mb-6">
          <SectionHeader
            title={editId ? "Edit Expense Head" : "Create Expense Head"}
            description="Categorize your operational and fixed costs."
            icon={<GridIcon className="h-6 w-6 text-[#1ec2bc]" />}
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <SectionCard title="Head Details">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Head Name" required className="sm:col-span-2">
                  <input
                    type="text"
                    value={form.head}
                    onChange={(e) => updateField("head", e.target.value)}
                    placeholder="e.g. Office Rent, Utility Bills, Salaries"
                    className={inputCls}
                  />
                </Field>
                <Field label="Description" className="sm:col-span-2">
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Details about what falls under this expense head"
                    className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                  />
                </Field>
                <Field label="Status" className="sm:col-span-2">
                  <div className="relative">
                    <select
                      value={form.status}
                      onChange={(e) => updateField("status", e.target.value)}
                      className="h-8 w-full appearance-none rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 pr-8 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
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
                className="inline-flex min-w-[120px] items-center justify-center rounded-xl bg-[#1ec2bc] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#18a29d] disabled:cursor-not-allowed disabled:opacity-60 shadow-sm shadow-[#1ec2bc]/20"
              >
                {submitting ? "Saving..." : editId ? "Update" : "Save"}
              </button>
            </div>
          </form>
        </Card>
        )}

        {/* Table — laid out to match ItemPage's table (icon badge + title +
           count on the left, actions on the right, same thead/tbody style) */}
        <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: PRIMARY }}
              >
                <GridIcon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Registered Expense Heads</h2>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {meta.total ?? expenseHeads.length} categories found
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <MdRefresh className="text-sm" /> Refresh
              </button>
              {canPrint && (
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <MdPrint className="text-sm" /> Print
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex flex-col items-center gap-2 py-16">
                <span
                  className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 dark:border-slate-700"
                  style={{ borderTopColor: PRIMARY }}
                />
                <p className="text-sm text-slate-400 dark:text-slate-500">Loading expense heads...</p>
              </div>
            ) : (
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500">
                    <th className="px-5 py-3 w-28 font-semibold">Code</th>
                    <th className="px-3 py-3 w-1/4 font-semibold">Head Name</th>
                    <th className="px-3 py-3 font-semibold">Description</th>
                    <th className="px-3 py-3 w-24 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {expenseHeads.map((eh) => (
                    <tr
                      key={eh.id}
                      className="group text-slate-600 transition-colors hover:bg-slate-50/80 dark:text-slate-300 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3 font-mono text-xs text-slate-400 dark:text-slate-500">
                        {eh.expense_code || `#${eh.id}`}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-800 dark:text-slate-100">
                        {eh.head}
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm truncate">
                          {eh.description || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={eh.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex justify-end gap-2 opacity-80 transition-opacity group-hover:opacity-100">
                          {canUpdate && (
                            <ActionButton
                              label="Edit"
                              tone="teal"
                              onClick={() => handleEdit(eh)}
                            />
                          )}
                          {canDelete && (
                            <ActionButton
                              label="Delete"
                              tone="rose"
                              onClick={() => handleDelete(eh.id)}
                            />
                          )}
                          {!canUpdate && !canDelete && (
                            <span className="text-[10px] text-slate-300 dark:text-slate-600 italic">
                              No actions
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {expenseHeads.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-16 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <span
                            className="flex h-12 w-12 items-center justify-center rounded-full"
                            style={{ backgroundColor: "#1ec2bc1a", color: PRIMARY }}
                          >
                            <GridIcon className="h-6 w-6" />
                          </span>
                          <p className="text-sm text-slate-400 dark:text-slate-500">No expense heads configured.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-5 py-3 text-[12px] text-slate-500 dark:text-slate-400">
              <span>
                Page {meta.page} of {meta.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() =>
                    dispatch(fetchExpenseHeads({ page: meta.page - 1, limit: meta.limit }))
                  }
                  className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() =>
                    dispatch(fetchExpenseHeads({ page: meta.page + 1, limit: meta.limit }))
                  }
                  className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}