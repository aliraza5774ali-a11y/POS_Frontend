import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  ActionButton,
  TableState,
  StatusAlert,
} from "../../../components/layout/PageShell.jsx";
import { MdRefresh, MdEdit, MdDeleteOutline } from "react-icons/md";
import { confirmAction } from "../../../components/ui/ConfimDialog.jsx";
import usePermissions from "../../../hooks/usePermissions.js"; // adjust path to match your project
import {
  fetchItemUnits,
  createItemUnit,
  updateItemUnit,
  deleteItemUnit,
  clearItemUnitError,
} from "../../../features/ItemUnit/itemUnitSlice.js";

function createEmptyForm() {
  return {
    unit_name: "",
    description: "",
  };
}

export default function ItemUnitPage() {
  const dispatch = useDispatch();
  const { can, canAny } = usePermissions();

  const canRead = can("ACCESS.ITEM_UNIT.READ");
  const canCreate = can("ACCESS.ITEM_UNIT.CREATE");
  const canUpdate = can("ACCESS.ITEM_UNIT.UPDATE");
  const canDelete = can("ACCESS.ITEM_UNIT.DELETE");
  const canSeeActionsColumn = canAny(["ACCESS.ITEM_UNIT.UPDATE", "ACCESS.ITEM_UNIT.DELETE"]);

  const { items: units, loading, saving, error } = useSelector((state) => state.itemUnits);

  const [form, setForm] = useState(createEmptyForm);
  const [editId, setEditId] = useState(null);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (canRead) dispatch(fetchItemUnits());
  }, [dispatch, canRead]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearItemUnitError());
    }
  }, [error, dispatch]);

  function validateForm() {
    if (!form.unit_name.trim()) {
      const msg = "Unit name is required.";
      setFormError(msg);
      toast.error(msg);
      return false;
    }
    const nameTaken = units.some(
      (u) =>
        u.unit_name.trim().toLowerCase() === form.unit_name.trim().toLowerCase() &&
        u.id !== editId,
    );
    if (nameTaken) {
      const msg = "A unit with that name already exists.";
      setFormError(msg);
      toast.error(msg);
      return false;
    }
    setFormError("");
    return true;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) return;

    const payload = {
      unit_name: form.unit_name.trim(),
      description: form.description.trim(),
    };

    if (editId) {
      const result = await dispatch(updateItemUnit({ id: editId, payload }));
      if (updateItemUnit.fulfilled.match(result)) {
        toast.success("Item unit updated successfully.");
        resetForm();
      }
    } else {
      const result = await dispatch(createItemUnit(payload));
      if (createItemUnit.fulfilled.match(result)) {
        toast.success("Item unit created successfully.");
        resetForm();
      }
    }
  }

  async function handleDelete(id) {
    const confirmed = await confirmAction({
      title: "Delete item unit",
      message: "This item unit will be removed from the list. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    const result = await dispatch(deleteItemUnit(id));
    if (deleteItemUnit.fulfilled.match(result)) {
      if (editId === id) resetForm();
      toast.success("Item unit deleted successfully.");
    }
  }

  function handleEdit(unit) {
    setEditId(unit.id);
    setForm({
      unit_name: unit.unit_name || "",
      description: unit.description || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditId(null);
    setForm(createEmptyForm());
    setFormError("");
  }

  if (!canRead) {
    return (
      <PageShell>
        <StatusAlert message="You don't have permission to view this page." type="error" />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Unit Setup</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create and manage measurement units for your products.
          </p>
        </div>

        {(canCreate || (editId && canUpdate)) && (
          <Card className="border-l-[6px] border-l-teal-500 p-3 mb-6">
            <SectionHeader
              title={editId ? "Edit Item Unit" : "New Item Unit"}
              description="Define measurement units for your products (e.g., kg, piece, liter)."
              icon={<ItemUnitIcon className="h-5 w-5" />}
            />

            <form onSubmit={handleSubmit} className="space-y-3">
              <StatusAlert message={formError} type="error" />

              <div className="grid gap-2 md:grid-cols-[280px_minmax(0,420px)]">
                <div>
                  <Field label="Unit Name" required>
                    <input
                      type="text"
                      value={form.unit_name}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, unit_name: event.target.value }))
                      }
                      placeholder="Enter unit name"
                      className="h-8 w-full max-w-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                    />
                  </Field>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    Example: Piece, Kg, Liter
                  </p>
                </div>

                <div>
                  <Field label="Description">
                    <textarea
                      rows={2}
                      value={form.description}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, description: event.target.value }))
                      }
                      placeholder="Short description"
                      className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                    />
                  </Field>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    Optional detail or abbreviation.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-w-[120px] items-center justify-center rounded-xl bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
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
        )}

        <Card className="p-0 overflow-hidden">
          <SectionHeader
            title="Item Unit List"
            description={`${units.length} defined units`}
            icon={<ListIcon className="h-5 w-5" />}
            action={
              <ActionButton
                icon={<MdRefresh />}
                label="Reset Form"
                variant="outline"
                onClick={resetForm}
              />
            }
          />

          {loading ? (
            <TableState message="Loading item units..." />
          ) : units.length === 0 ? (
            <TableState message="No item units added yet." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                  <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-teal-400">
                    <th className="px-5 py-3 w-12">#</th>
                    <th className="px-5 py-3">Unit Details</th>
                    {canSeeActionsColumn && <th className="px-5 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {units.map((unit, index) => (
                    <motion.tr
                      key={unit.id ?? index}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="group transition-colors hover:bg-teal-50/30 dark:hover:bg-teal-900/10"
                    >
                      <td className="px-5 py-4 text-[11px] text-slate-400 font-mono">
                        {index + 1}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                            {unit.unit_name}
                          </span>
                          {unit.description && (
                            <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                              {unit.description}
                            </span>
                          )}
                        </div>
                      </td>
                      {canSeeActionsColumn && (
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {canUpdate && (
                              <ActionButton
                                icon={<MdEdit />}
                                label="Edit"
                                variant="outline"
                                onClick={() => handleEdit(unit)}
                              />
                            )}
                            {canDelete && (
                              <ActionButton
                                icon={<MdDeleteOutline />}
                                label="Delete"
                                variant="danger"
                                onClick={() => handleDelete(unit.id)}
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

function ItemUnitIcon({ className }) {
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
        d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3"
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