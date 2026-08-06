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
  StatusChip,
  ActionButton,
  StatusAlert,
} from "../../components/layout/PageShell.jsx";
import { MdRefresh, MdEdit, MdDeleteOutline } from "react-icons/md";
import { confirmAction } from "../../components/ui/ConfimDialog.jsx";
import usePermissions from "../../hooks/usePermissions"; // adjust path if different
import {
  fetchSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  clearSuppliersError,
} from "../../features/supplier/supplierSlice";

const PERMISSIONS = {
  READ: "ACCESS.SUPPLIERS.READ",
  CREATE: "ACCESS.SUPPLIERS.CREATE",
  UPDATE: "ACCESS.SUPPLIERS.UPDATE",
  DELETE: "ACCESS.SUPPLIERS.DELETE",
};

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
        <span className={`h-3 w-1 rounded-full ${style.accent} dark:bg-white`} />
        <h3 className="text-[12px] font-bold text-slate-800 dark:text-white uppercase tracking-tight">
          {title}
        </h3>
      </div>
      {children}
    </div>
  );
}

/**
 * PageShell doesn't export a Toggle, so this is a small local one that
 * matches the same visual language (teal accent, rounded pill switch).
 */
function Toggle({ enabled, onChange, label, description }) {
  return (
    <label className="flex items-center justify-between gap-3 py-1">
      <span className="min-w-0">
        {label && (
          <span className="block text-[12.5px] font-medium text-slate-700 dark:text-slate-200">
            {label}
          </span>
        )}
        {description && (
          <span className="block text-[11px] text-slate-400 dark:text-slate-500">
            {description}
          </span>
        )}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => onChange(!enabled)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
          enabled ? "bg-teal-500" : "bg-slate-200 dark:bg-slate-700"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            enabled ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </button>
    </label>
  );
}

function SelectField({ label, required = false, value, onChange, options, placeholder }) {
  return (
    <Field label={label} required={required}>
      <div className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-full appearance-none rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 pr-7 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-slate-400 dark:text-slate-500 transition-colors">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    </Field>
  );
}

function TruckIcon({ className }) {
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
        d="M8 7h12m0 0l3 5v6H8m12-11V5H3v13h2m0 0a2 2 0 104 0m-4 0a2 2 0 114 0m7 0a2 2 0 104 0m-4 0a2 2 0 114 0M8 7H3"
      />
    </svg>
  );
}

function createEmptyForm() {
  return {
    supplierName: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    paymentTerms: "Cash",
    creditLimit: "",
    openingBalance: "",
    status: true,
  };
}

export default function SupplierPage() {
  const dispatch = useDispatch();
  const { can } = usePermissions();
  const {
    items: suppliers,
    loading,
    saving,
    error,
  } = useSelector((state) => state.suppliers);

  const canRead = can(PERMISSIONS.READ);
  const canCreate = can(PERMISSIONS.CREATE);
  const canUpdate = can(PERMISSIONS.UPDATE);
  const canDelete = can(PERMISSIONS.DELETE);

  const [form, setForm] = useState(createEmptyForm);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (canRead) dispatch(fetchSuppliers());
  }, [dispatch, canRead]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearSuppliersError());
    }
  }, [error, dispatch]);

  function validateForm() {
    if (!form.supplierName.trim() || !form.paymentTerms) {
      const msg = "Supplier Name and Payment Terms are required.";
      setFormError(msg);
      toast.error(msg);
      return false;
    }
    if (
      form.paymentTerms === "Credit" &&
      (!form.creditLimit || parseFloat(form.creditLimit) <= 0)
    ) {
      const msg = "A valid Credit Limit is required when Terms are Credit.";
      setFormError(msg);
      toast.error(msg);
      return false;
    }
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      const msg = "Enter a valid email address.";
      setFormError(msg);
      toast.error(msg);
      return false;
    }
    setFormError("");
    return true;
  }

function buildPayload() {
  return {
    supplier_name: form.supplierName.trim(),
    contact_person: form.contactPerson.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    address: form.address.trim(),
    payment_terms: form.paymentTerms,
    credit_limit: form.paymentTerms === "Credit" ? parseFloat(form.creditLimit) : 0,
    opening_balance: form.openingBalance ? parseFloat(form.openingBalance) : 0,
    status: form.status ? 1 : 0,
  };
}

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    if (editId) {
      const result = await dispatch(updateSupplier({ id: editId, ...buildPayload() }));
      if (updateSupplier.fulfilled.match(result)) {
        toast.success("Supplier updated successfully.");
        resetForm();
      }
    } else {
      const result = await dispatch(createSupplier(buildPayload()));
      if (createSupplier.fulfilled.match(result)) {
        toast.success("Supplier saved successfully.");
        resetForm();
      }
    }
  }

  async function handleDelete(id) {
    const confirmed = await confirmAction({
      title: "Delete supplier",
      message: "This supplier will be removed from the list. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    const result = await dispatch(deleteSupplier(id));
    if (deleteSupplier.fulfilled.match(result)) {
      if (editId === id) resetForm();
      toast.success("Supplier deleted successfully.");
    }
  }

  function handleEdit(s) {
  setEditId(s.id);
  setForm({
    supplierName: s.supplier_name || "",
    contactPerson: s.contact_person || "",
    phone: s.phone || "",
    email: s.email || "",
    address: s.address || "",
    paymentTerms: s.payment_terms || "Cash",
    creditLimit: s.credit_limit || "",
    openingBalance: s.opening_balance ?? "",
    status: s.status === 1 || s.status === true,
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

  function resetForm() {
    setEditId(null);
    setForm(createEmptyForm());
    setFormError("");
  }

  function updateField(key, value) {
    setForm((current) => {
      const updated = { ...current, [key]: value };
      if (key === "paymentTerms" && value === "Cash") {
        updated.creditLimit = "";
      }
      return updated;
    });
  }

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-md p-6 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            You don't have permission to view Suppliers.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Contact your administrator if you believe this is a mistake.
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
            Suppliers
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Register and manage material suppliers for your inventory.
          </p>
        </div>

        {(canCreate || (editId && canUpdate)) && (
        <Card className="mx-auto max-w-5xl border-l-[6px] border-l-teal-500 p-3 mb-6">
          <SectionHeader
            title={editId ? "Edit Supplier" : "Supplier Registration"}
            description="Enter vendor contact, operation location, and commercial terms."
            icon={<TruckIcon className="h-5 w-5" />}
          />

          <form onSubmit={handleSubmit} className="space-y-3">
            <StatusAlert message={formError} type="error" />

            <SectionCard color="teal" title="Business & Contact Details">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Supplier Name" required className="lg:col-span-3">
                  <input
                    type="text"
                    value={form.supplierName}
                    onChange={(e) => updateField("supplierName", e.target.value)}
                    placeholder="Official company or provider name"
                    className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                  />
                </Field>
                <Field label="Contact Person">
                  <input
                    type="text"
                    value={form.contactPerson}
                    onChange={(e) => updateField("contactPerson", e.target.value)}
                    placeholder="Key account representative"
                    className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                  />
                </Field>
                {/* <Field label="Designation">
                  <input
                    type="text"
                    value={form.designation}
                    onChange={(e) => updateField("designation", e.target.value)}
                    placeholder="e.g. Distributor Manager"
                    className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                  />
                </Field> */}
                <Field label="Phone/Mobile Number">
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="Dial number"
                    className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                  />
                </Field>
                <Field label="Email Address">
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="supplier@domain.com"
                    className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                  />
                </Field>
                <Field label="Commercial Address" className="sm:col-span-2">
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="Operating address"
                    className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                  />
                </Field>
              </div>
            </SectionCard>

            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)]">
              <SectionCard color="emerald" title="Financial & Tax">
                <div className="grid gap-2 sm:grid-cols-2">
                  <SelectField
                    label="Payment Terms"
                    required
                    value={form.paymentTerms}
                    onChange={(v) => updateField("paymentTerms", v)}
                    options={[
                      { value: "Cash", label: "Cash" },
                      { value: "Credit", label: "Credit" },
                    ]}
                  />
                  <Field label="Credit Limit" required={form.paymentTerms === "Credit"}>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        disabled={form.paymentTerms === "Cash"}
                        value={form.creditLimit}
                        onChange={(e) => updateField("creditLimit", e.target.value)}
                        placeholder="0.00"
                        className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 pr-10 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-slate-50 dark:disabled:bg-slate-800/50 disabled:opacity-60 transition-colors"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[9px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 transition-colors">
                        PKR
                      </span>
                    </div>
                  </Field>
                  <Field label="Opening Balance">
  <div className="relative">
    <input
      type="number"
      step="0.01"
      value={form.openingBalance}
      onChange={(e) => updateField("openingBalance", e.target.value)}
      placeholder="0.00"
      disabled={!!editId}
      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 pr-10 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-slate-50 dark:disabled:bg-slate-800/50 disabled:opacity-60 transition-colors"
    />
    <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[9px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
      PKR
    </span>
  </div>
</Field>
                  {/* <Field label="NTN">
                    <input
                      type="text"
                      value={form.ntn}
                      onChange={(e) => updateField("ntn", e.target.value)}
                      placeholder="National Tax Number"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field> */}
                  {/* <Field label="GST Number">
                    <input
                      type="text"
                      value={form.gstNumber}
                      onChange={(e) => updateField("gstNumber", e.target.value)}
                      placeholder="Sales Tax Number"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field> */}
                </div>
              </SectionCard>

              <div className="flex flex-col gap-3">
                <SectionCard color="cyan" title="System Settings">
                  <Toggle
                    enabled={form.status}
                    onChange={(v) => updateField("status", v)}
                    label="Supplier Status"
                    description="Active suppliers can be invoiced."
                  />
                </SectionCard>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-w-[100px] items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 transition hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-w-[120px] items-center justify-center rounded-xl bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : editId ? "Update" : "Save"}
              </button>
            </div>
          </form>
        </Card>
        )}

        <Card className="mx-auto max-w-5xl p-0 overflow-hidden">
          <SectionHeader
            title="Supplier List"
            description={`${suppliers.length} vendors registered`}
            icon={<TruckIcon className="h-5 w-5" />}
            action={
              <ActionButton
                icon={<MdRefresh />}
                label="Refresh"
                variant="outline"
                onClick={() => dispatch(fetchSuppliers())}
              />
            }
          />
          {loading ? (
            <TableState message="Loading suppliers..." />
          ) : suppliers.length === 0 ? (
            <TableState message="No suppliers added yet." />
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800 text-left transition-colors">
                <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-teal-400">
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3 text-center">Payment Terms</th>
                    <th className="px-5 py-3">Status</th>
                    {(canUpdate || canDelete) && (
                      <th className="px-5 py-3 text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900 transition-colors">
                  {suppliers.map((s) => (
                    <motion.tr
                      key={s.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="group transition-colors hover:bg-teal-50/30 dark:hover:bg-teal-900/10"
                    >
                      <td className="px-5 py-4 font-bold text-slate-800 dark:text-slate-200">
                        {s.supplier_name}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="text-[12px] font-medium text-slate-700 dark:text-slate-300">
                            {s.phone || "-"}
                          </span>
                          {s.contact_person && (
                            <span className="text-[10px] text-teal-600 font-semibold uppercase">
                              {s.contact_person}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-center">
                          <StatusChip
                            label={s.payment_terms}
                            tone={s.payment_terms === "Cash" ? "indigo" : "amber"}
                          />
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <StatusChip
                          label={s.status === 1 ? "Active" : "Inactive"}
                          tone={s.status === 1 ? "emerald" : "rose"}
                        />
                      </td>
                      {(canUpdate || canDelete) && (
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {canUpdate && (
                              <ActionButton
                                icon={<MdEdit />}
                                label="Edit"
                                variant="outline"
                                onClick={() => handleEdit(s)}
                              />
                            )}
                            {canDelete && (
                              <ActionButton
                                icon={<MdDeleteOutline />}
                                label="Delete"
                                variant="danger"
                                onClick={() => handleDelete(s.id)}
                              />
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