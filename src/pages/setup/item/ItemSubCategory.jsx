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
  StatusChip,
  StatusAlert,
} from "../../../components/layout/PageShell.jsx";
import { confirmAction } from "../../../components/ui/ConfimDialog.jsx";
import { RowActions } from "../../../components/ui/DataTable.jsx";
import { MdRefresh, MdEdit, MdDeleteOutline } from "react-icons/md";
import usePermissions from "../../../hooks/usePermissions"; // adjust path if different
import {
  fetchSubcategories,
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
  clearSubcategoriesError,
} from "../../../features/subCategory/subcategorySlice";
import { fetchCategories } from "../../../features/category/categorySlice";

const PERMISSIONS = {
  READ: "ACCESS.ITEM_SUBCATEGORY.READ",
  CREATE: "ACCESS.ITEM_SUBCATEGORY.CREATE",
  UPDATE: "ACCESS.ITEM_SUBCATEGORY.UPDATE",
  DELETE: "ACCESS.ITEM_SUBCATEGORY.DELETE",
};

/**
 * PageShell doesn't export a Toggle, so this is a small local one that
 * matches the same visual language (teal accent, rounded pill switch).
 */
function Toggle({ enabled, onChange, label, description }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-2.5 transition-colors">
      <div className="min-w-0 flex-1">
        {label && (
          <span className="block text-[12px] font-semibold text-slate-700 dark:text-slate-200">
            {label}
          </span>
        )}
        {description && (
          <span className="block text-[11px] text-slate-400 dark:text-slate-500 leading-tight mt-0.5">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => onChange(!enabled)}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
          enabled ? "bg-teal-600" : "bg-slate-300 dark:bg-slate-700"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
            enabled ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export default function SubCategory() {
  const dispatch = useDispatch();
  const { can } = usePermissions();

  const {
    items: subcategories,
    loading,
    saving,
    error,
  } = useSelector((state) => state.subcategories);
  const { items: categories } = useSelector((state) => state.categories);

  const canRead = can(PERMISSIONS.READ);
  const canCreate = can(PERMISSIONS.CREATE);
  const canUpdate = can(PERMISSIONS.UPDATE);
  const canDelete = can(PERMISSIONS.DELETE);

  const [form, setForm] = useState({
    category_id: "",
    subcategory_name: "",
    is_enable: true,
  });
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (canRead) {
      dispatch(fetchSubcategories());
      // Needed for the "Parent category" dropdown; reuses the same
      // categories slice/thunk built for the Category Setup page.
      dispatch(fetchCategories());
    }
  }, [dispatch, canRead]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearSubcategoriesError());
    }
  }, [error, dispatch]);

  const enabledCategories = useMemo(
    () => categories.filter((category) => category.is_enable === 1 || category.is_enable === true),
    [categories]
  );

  function getCategoryName(id) {
    return categories.find((category) => `${category.id}` === `${id}`)?.category_name || "Unknown category";
  }

  function validateForm() {
    if (!form.category_id) {
      const msg = "Please select a category first.";
      setFormError(msg);
      toast.error(msg);
      return false;
    }
    if (!form.subcategory_name.trim()) {
      const msg = "Subcategory name is required.";
      setFormError(msg);
      toast.error(msg);
      return false;
    }
    const nameTaken = subcategories.some(
      (s) =>
        s.category_id === Number(form.category_id) &&
        s.sub_category_name.trim().toLowerCase() === form.subcategory_name.trim().toLowerCase() &&
        s.id !== editId
    );
    if (nameTaken) {
      const msg = "That subcategory already exists under this category.";
      setFormError(msg);
      toast.error(msg);
      return false;
    }
    setFormError("");
    return true;
  }

  function buildPayload() {
    return {
      category_id: Number(form.category_id),
      sub_category_name: form.subcategory_name.trim(),
      is_enable: form.is_enable ? 1 : 0,
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    if (editId) {
      const result = await dispatch(updateSubcategory({ id: editId, ...buildPayload() }));
      if (updateSubcategory.fulfilled.match(result)) {
        toast.success("Subcategory updated successfully.");
        resetForm();
      }
    } else {
      const result = await dispatch(createSubcategory(buildPayload()));
      if (createSubcategory.fulfilled.match(result)) {
        toast.success("Subcategory created successfully.");
        resetForm();
      }
    }
  }

  async function handleDelete(id) {
    const confirmed = await confirmAction({
      title: "Delete subcategory",
      message: "This subcategory will be removed from the list. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    const result = await dispatch(deleteSubcategory(id));
    if (deleteSubcategory.fulfilled.match(result)) {
      if (editId === id) resetForm();
      toast.success("Subcategory deleted successfully.");
    }
  }

  function handleEdit(subcategory) {
    setEditId(subcategory.id);
    setForm({
      category_id: `${subcategory.category_id ?? ""}`,
      subcategory_name: subcategory.sub_category_name || "",
      is_enable: subcategory.is_enable === 1 || subcategory.is_enable === true,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditId(null);
    setForm({
      category_id: "",
      subcategory_name: "",
      is_enable: true,
    });
    setFormError("");
  }

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-md p-6 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            You don't have permission to view Subcategories.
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
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Subcategory Setup</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Link each subcategory to a parent category for organized inventory.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {(canCreate || (editId && canUpdate)) && (
            <div className="lg:col-span-4">
              <Card className="border-l-[6px] border-l-teal-500 p-4">
                <SectionHeader
                  title={editId ? "Edit Subcategory" : "New Subcategory"}
                  description="Choose a category, then enter the subcategory name."
                  icon={<SubCategoryIcon className="h-5 w-5" />}
                />

                <form onSubmit={handleSubmit} className="space-y-3 mt-3">
                  <StatusAlert message={formError} type="error" />

                  <Field label="Parent category" required>
                    <div className="relative">
                      <select
                        value={form.category_id}
                        onChange={(event) =>
                          setForm((current) => ({ ...current, category_id: event.target.value }))
                        }
                        className="h-8 w-full appearance-none rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 pr-7 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                      >
                        <option value="">Select a category</option>
                        {enabledCategories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.category_name}
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-slate-400 dark:text-slate-500">
                        <ChevronDownIcon className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </Field>
                  <p className="-mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                    Only enabled categories are shown.
                  </p>

                  <Field label="Subcategory name" required>
                    <input
                      type="text"
                      value={form.subcategory_name}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, subcategory_name: event.target.value }))
                      }
                      disabled={!form.category_id}
                      placeholder="Enter subcategory name"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-slate-50 dark:disabled:bg-slate-800/50 disabled:text-slate-400"
                    />
                  </Field>
                  <p className="-mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                    {form.category_id ? `Selected: ${getCategoryName(form.category_id)}` : "Select a category to continue."}
                  </p>

                  <Toggle
                    enabled={form.is_enable}
                    onChange={(value) => setForm((current) => ({ ...current, is_enable: value }))}
                    label="Enable subcategory"
                    description="Use the toggle when the subcategory should appear in active selection lists."
                  />

                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-w-[100px] items-center justify-center rounded-xl bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? "Saving..." : editId ? "Update" : "Add"}
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 transition hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </Card>
            </div>
          )}

          <div className={canCreate || (editId && canUpdate) ? "lg:col-span-8" : "lg:col-span-12"}>
            <Card className="p-0 overflow-hidden">
              <SectionHeader
                title="Subcategory list"
                description={`${subcategories.length} subcategories linked to categories`}
                icon={<ListIcon className="h-5 w-5" />}
                action={
                  <ActionButton
                    icon={<MdRefresh />}
                    label="Refresh"
                    variant="outline"
                    onClick={() => dispatch(fetchSubcategories())}
                  />
                }
              />

              {loading ? (
                <TableState message="Loading subcategories..." />
              ) : subcategories.length === 0 ? (
                <TableState message="No subcategories added yet." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                    <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                      <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-teal-400">
                        <th className="px-5 py-3 w-12">#</th>
                        <th className="px-5 py-3">Subcategory</th>
                        <th className="px-5 py-3">Category</th>
                        <th className="px-5 py-3">Status</th>
                        {(canUpdate || canDelete) && (
                          <th className="px-5 py-3 text-right">Actions</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900">
                      {subcategories.map((subcategory, index) => (
                        <motion.tr
                          key={subcategory.id ?? index}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="group transition-colors hover:bg-teal-50/30 dark:hover:bg-teal-900/10"
                        >
                          <td className="px-5 py-4 text-[11px] text-slate-400 font-mono">
                            {index + 1}
                          </td>
                          <td className="px-5 py-4 font-medium text-slate-800 dark:text-slate-200">
                            {subcategory.sub_category_name}
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex rounded-full bg-teal-50 dark:bg-teal-400/10 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:text-teal-300">
                              {subcategory.category_name || getCategoryName(subcategory.category_id)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <StatusChip
                              label={subcategory.is_enable === 1 || subcategory.is_enable === true ? "Enabled" : "Disabled"}
                              tone={subcategory.is_enable === 1 || subcategory.is_enable === true ? "emerald" : "rose"}
                            />
                          </td>
                          {(canUpdate || canDelete) && (
                            <td className="px-5 py-4 text-right">
                              <RowActions
                                onEdit={canUpdate ? () => handleEdit(subcategory) : undefined}
                                onDelete={canDelete ? () => handleDelete(subcategory.id) : undefined}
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
          </div>
        </div>
      </div>
    </PageShell>
  );
}

function SubCategoryIcon({ className }) {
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
        d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a3 3 0 006 0M9 5a3 3 0 016 0"
      />
    </svg>
  );
}

function ListIcon({ className }) {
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
        d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"
      />
    </svg>
  );
}

function ChevronDownIcon({ className }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}