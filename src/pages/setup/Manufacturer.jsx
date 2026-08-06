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
  fetchManufacturers,
  createManufacturer,
  updateManufacturer,
  deleteManufacturer,
  clearManufacturersError,
} from "../../features/manufacturer/manufacturerSlice";

const PERMISSIONS = {
  READ: "ACCESS.MANUFACTURERS.READ",
  CREATE: "ACCESS.MANUFACTURERS.CREATE",
  UPDATE: "ACCESS.MANUFACTURERS.UPDATE",
  DELETE: "ACCESS.MANUFACTURERS.DELETE",
  PRINT: "ACCESS.MANUFACTURERS.PRINT",
};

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

function FactoryIcon({ className }) {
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
        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
      />
    </svg>
  );
}

// No manufacturerId field — backend auto-generates MFR00X on create.
function createEmptyForm() {
  return {
    manufacturerName: "",
    address: "",
    email: "",
    phone: "",
    contactPerson: "",
    mobileNumber: "",
    designation: "",
    ntn: "",
    gstNumber: "",
    status: true,
  };
}

export default function Manufacturers() {
  const dispatch = useDispatch();
  const { can } = usePermissions();
  const {
    items: manufacturers,
    loading,
    saving,
    error,
  } = useSelector((state) => state.manufacturers);

  const canRead = can(PERMISSIONS.READ);
  const canCreate = can(PERMISSIONS.CREATE);
  const canUpdate = can(PERMISSIONS.UPDATE);
  const canDelete = can(PERMISSIONS.DELETE);

  const [form, setForm] = useState(createEmptyForm);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (canRead) dispatch(fetchManufacturers());
  }, [dispatch, canRead]);

  // Surface any thunk-level error (network/server) as a toast, then clear it
  // so it doesn't refire on unrelated re-renders.
  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearManufacturersError());
    }
  }, [error, dispatch]);

  function validateForm() {
    if (!form.manufacturerName.trim()) {
      const msg = "Manufacturer Name is required.";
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
      manufacturer_name: form.manufacturerName.trim(),
      contact_person: form.contactPerson.trim(),
      designation: form.designation.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      mobile: form.mobileNumber.trim(),
      address: form.address.trim(),
      ntn: form.ntn.trim(),
      gst: form.gstNumber.trim(),
      status: form.status ? 1 : 0,
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    if (editId) {
      const result = await dispatch(updateManufacturer({ id: editId, ...buildPayload() }));
      if (updateManufacturer.fulfilled.match(result)) {
        toast.success("Manufacturer updated successfully.");
        resetForm();
      }
    } else {
      const result = await dispatch(createManufacturer(buildPayload()));
      if (createManufacturer.fulfilled.match(result)) {
        toast.success("Manufacturer saved successfully.");
        resetForm();
      }
    }
  }

  async function handleDelete(id) {
    const confirmed = await confirmAction({
      title: "Delete manufacturer",
      message: "This manufacturer will be removed from the list. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    const result = await dispatch(deleteManufacturer(id));
    if (deleteManufacturer.fulfilled.match(result)) {
      if (editId === id) resetForm();
      toast.success("Manufacturer deleted successfully.");
    }
  }

  function handleEdit(m) {
    setEditId(m.id);
    setForm({
      manufacturerName: m.manufacturer_name || "",
      address: m.address || "",
      email: m.email || "",
      phone: m.phone || "",
      contactPerson: m.contact_person || "",
      mobileNumber: m.mobile || "",
      designation: m.designation || "",
      ntn: m.ntn || "",
      gstNumber: m.gst || "",
      status: m.status === 1 || m.status === true,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditId(null);
    setForm(createEmptyForm());
    setFormError("");
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-md p-6 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            You don't have permission to view Manufacturers.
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
            Manufacturers
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Register and manage manufacturers to link with your inventory items.
          </p>
        </div>

        {(canCreate || (editId && canUpdate)) && (
        <Card className="mx-auto max-w-5xl border-l-[6px] border-l-teal-500 p-3 mb-6">
          <SectionHeader
            title={editId ? "Edit Manufacturer" : "Manufacturer Registration"}
            description="Enter primary, contact, and tax details for the manufacturer."
            icon={<FactoryIcon className="h-5 w-5" />}
          />

          <form onSubmit={handleSubmit} className="space-y-3">
            <StatusAlert message={formError} type="error" />
            <SectionCard color="teal" title="Primary Details">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Manufacturer Name" required className="lg:col-span-2">
                  <input
                    type="text"
                    value={form.manufacturerName}
                    onChange={(e) => updateField("manufacturerName", e.target.value)}
                    placeholder="Full name of manufacturer"
                    className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                  />
                </Field>
                {editId && (
                  <Field label="Manufacturer ID">
                    <input
                      type="text"
                      disabled
                      value={
                        manufacturers.find((m) => m.id === editId)?.manufacturer_id || ""
                      }
                      className="h-8 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-500 px-2.5 text-[12px] outline-none"
                    />
                  </Field>
                )}
              </div>
            </SectionCard>

            <SectionCard color="emerald" title="Contact & Personnel">
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Contact Person">
                    <input
                      type="text"
                      value={form.contactPerson}
                      onChange={(e) => updateField("contactPerson", e.target.value)}
                      placeholder="Representative name"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>
                  <Field label="Designation">
                    <input
                      type="text"
                      value={form.designation}
                      onChange={(e) => updateField("designation", e.target.value)}
                      placeholder="e.g. Sales Manager"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>
                  <Field label="Email Address">
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="contact@manufacturer.com"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>
                  <Field label="Phone/Landline">
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      placeholder="Phone number"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>
                  <Field label="Mobile Number">
                    <input
                      type="tel"
                      value={form.mobileNumber}
                      onChange={(e) => updateField("mobileNumber", e.target.value)}
                      placeholder="Mobile number"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>
                </div>
                <div className="grid gap-2">
                  <Field label="Physical Address">
                    <textarea
                      rows={2}
                      value={form.address}
                      onChange={(e) => updateField("address", e.target.value)}
                      placeholder="Complete headquarters or factory address"
                      className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>
                </div>
              </div>
            </SectionCard>

            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)]">
              <SectionCard color="cyan" title="Tax Information">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="NTN">
                    <input
                      type="text"
                      value={form.ntn}
                      onChange={(e) => updateField("ntn", e.target.value)}
                      placeholder="National Tax Number"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>
                  <Field label="GST Number">
                    <input
                      type="text"
                      value={form.gstNumber}
                      onChange={(e) => updateField("gstNumber", e.target.value)}
                      placeholder="Sales Tax Number"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                    />
                  </Field>
                </div>
              </SectionCard>

              <div className="flex flex-col gap-3">
                <SectionCard color="teal" title="System Settings">
                  <Toggle
                    enabled={form.status}
                    onChange={(v) => updateField("status", v)}
                    label="Manufacturer Status"
                    description="Active manufacturers are selectable."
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
            title="Manufacturer List"
            description={`${manufacturers.length} manufacturers registered`}
            icon={<FactoryIcon className="h-5 w-5" />}
            action={
              <ActionButton
                icon={<MdRefresh />}
                label="Refresh"
                variant="outline"
                onClick={() => dispatch(fetchManufacturers())}
              />
            }
          />
          {loading ? (
            <TableState message="Loading manufacturers..." />
          ) : manufacturers.length === 0 ? (
            <TableState message="No manufacturers added yet." />
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800 text-left transition-colors">
                <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-teal-400">
                    <th className="px-5 py-3">MFG-ID</th>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Status</th>
                    {(canUpdate || canDelete) && (
                      <th className="px-5 py-3 text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900 transition-colors">
                  {manufacturers.map((m) => (
                    <motion.tr
                      key={m.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="group transition-colors hover:bg-teal-50/30 dark:hover:bg-teal-900/10"
                    >
                      <td className="px-5 py-4 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        {m.manufacturer_id}
                      </td>
                      <td className="px-5 py-4 font-bold text-slate-800 dark:text-slate-200">
                        {m.manufacturer_name}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="text-[12px] font-medium text-slate-700 dark:text-slate-300">
                            {m.phone || m.mobile || "-"}
                          </span>
                          {m.contact_person && (
                            <span className="text-[10px] text-teal-600 font-semibold uppercase">
                              {m.contact_person}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <StatusChip
                          label={m.status === 1 ? "Active" : "Inactive"}
                          tone={m.status === 1 ? "emerald" : "rose"}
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
                                onClick={() => handleEdit(m)}
                              />
                            )}
                            {canDelete && (
                              <ActionButton
                                icon={<MdDeleteOutline />}
                                label="Delete"
                                variant="danger"
                                onClick={() => handleDelete(m.id)}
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