import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { motion } from 'framer-motion'
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  TableState,
  ActionButton,
  StatusChip,
  StatusAlert,
} from '../../../components/layout/PageShell.jsx'
import { confirmAction } from '../../../components/ui/ConfimDialog.jsx'
import { MdRefresh, MdEdit, MdDeleteOutline } from 'react-icons/md'
import usePermissions from '../../../hooks/usePermissions' // adjust path if different
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  clearCategoriesError,
} from '../../../features/category/categorySlice'

const PERMISSIONS = {
  READ: 'ACCESS.ITEM_CATEGORY.READ',
  CREATE: 'ACCESS.ITEM_CATEGORY.CREATE',
  UPDATE: 'ACCESS.ITEM_CATEGORY.UPDATE',
  DELETE: 'ACCESS.ITEM_CATEGORY.DELETE',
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
          enabled ? 'bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            enabled ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </button>
    </label>
  )
}

function createEmptyForm() {
  return {
    category_name: '',
    is_enable: true,
  }
}

export default function CategoryPage() {
  const dispatch = useDispatch()
  const { can } = usePermissions()
  const {
    items: categories,
    loading,
    saving,
    error,
  } = useSelector((state) => state.categories)

  const canRead = can(PERMISSIONS.READ)
  const canCreate = can(PERMISSIONS.CREATE)
  const canUpdate = can(PERMISSIONS.UPDATE)
  const canDelete = can(PERMISSIONS.DELETE)

  const [form, setForm] = useState(createEmptyForm)
  const [editId, setEditId] = useState(null)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (canRead) dispatch(fetchCategories())
  }, [dispatch, canRead])

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearCategoriesError())
    }
  }, [error, dispatch])

  function validateForm() {
    if (!form.category_name.trim()) {
      const msg = 'Category name is required.'
      setFormError(msg)
      toast.error(msg)
      return false
    }
    const nameTaken = categories.some(
      (c) =>
        c.category_name.trim().toLowerCase() === form.category_name.trim().toLowerCase() &&
        c.id !== editId,
    )
    if (nameTaken) {
      const msg = 'A category with that name already exists.'
      setFormError(msg)
      toast.error(msg)
      return false
    }
    setFormError('')
    return true
  }

  function buildPayload() {
    return {
      category_name: form.category_name.trim(),
      is_enable: form.is_enable ? 1 : 0,
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validateForm()) return

    if (editId) {
      const result = await dispatch(updateCategory({ id: editId, ...buildPayload() }))
      if (updateCategory.fulfilled.match(result)) {
        toast.success('Category updated successfully.')
        resetForm()
      }
    } else {
      const result = await dispatch(createCategory(buildPayload()))
      if (createCategory.fulfilled.match(result)) {
        toast.success('Category created successfully.')
        resetForm()
      }
    }
  }

  async function handleDelete(id) {
  console.log('handleDelete called with id:', id);
  const confirmed = await confirmAction({
    title: 'Delete category',
    message: 'This category will be removed from the list. This action cannot be undone.',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel',
    type: 'danger',
  })
  console.log('confirmed:', confirmed);
  if (!confirmed) return

  console.log('about to dispatch deleteCategory');
  const result = await dispatch(deleteCategory(id))
  console.log('dispatch result:', result);
  if (deleteCategory.fulfilled.match(result)) {
    if (editId === id) resetForm()
    toast.success('Category deleted successfully.')
  } else {
    console.log('Delete failed:', result);
    toast.error(result.payload || 'Failed to delete category.');
  }
}

  function handleEdit(category) {
    setEditId(category.id)
    setForm({
      category_name: category.category_name || '',
      is_enable: category.is_enable === 1 || category.is_enable === true,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setEditId(null)
    setForm(createEmptyForm())
    setFormError('')
  }

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-md p-6 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            You don't have permission to view Categories.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Contact your administrator if you believe this is a mistake.
          </p>
        </Card>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Category Setup</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organize and manage your primary item classifications.
          </p>
        </div>

        {(canCreate || (editId && canUpdate)) && (
        <Card className="border-l-[6px] border-l-teal-500 p-3 mb-6">
          <SectionHeader
            title={editId ? 'Edit category' : 'New category'}
            description="Create or update a primary item classification."
            icon={
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.53 0 1.04.21 1.41.59l7 7a2 2 0 010 2.82l-7 7a2 2 0 01-2.82 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" />
              </svg>
            }
          />

          <form onSubmit={handleSubmit} className="space-y-3">
            <StatusAlert message={formError} type="error" />

            {/* Field doesn't support a `hint` prop, so the example text is
                a plain helper line under the label instead. */}
            <Field label="Category name" required>
              <input
                type="text"
                value={form.category_name}
                onChange={(e) => setForm((current) => ({ ...current, category_name: e.target.value }))}
                placeholder="Enter category name"
                className="h-8 w-full max-w-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              />
            </Field>
            <p className="-mt-2 text-[11px] text-slate-400 dark:text-slate-500">
              Example: Beverages, Snacks, Dairy
            </p>

            <Toggle
              enabled={form.is_enable}
              onChange={(value) => setForm((current) => ({ ...current, is_enable: value }))}
              label="Enable category"
              description="Enabled categories are visible in POS and inventory forms."
            />

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-w-[120px] items-center justify-center rounded-xl bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Saving...' : editId ? 'Update' : 'Add'}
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
            title="Category list"
            description={`${categories.length} categories configured`}
            icon={
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            }
            action={
              <ActionButton
                icon={<MdRefresh />}
                label="Refresh"
                variant="outline"
                onClick={() => dispatch(fetchCategories())}
              />
            }
          />

          {loading ? (
            <TableState message="Loading categories..." />
          ) : categories.length === 0 ? (
            <TableState message="No categories added yet." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                  <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-teal-400">
                    <th className="px-5 py-3 w-12">#</th>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Status</th>
                    {(canUpdate || canDelete) && (
                      <th className="px-5 py-3 text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {categories.map((category, index) => (
                    <motion.tr
                      key={category.id ?? index}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="group transition-colors hover:bg-teal-50/30 dark:hover:bg-teal-900/10"
                    >
                      <td className="px-5 py-4 text-[11px] text-slate-400 font-mono">
                        {index + 1}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-800 dark:text-slate-200">
                        {category.category_name}
                      </td>
                      <td className="px-5 py-4">
                        <StatusChip
                          label={category.is_enable === 1 || category.is_enable === true ? 'Enabled' : 'Disabled'}
                          tone={category.is_enable === 1 || category.is_enable === true ? 'emerald' : 'rose'}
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
                                onClick={() => handleEdit(category)}
                              />
                            )}
                            {canDelete && (
                              <ActionButton
                                icon={<MdDeleteOutline />}
                                label="Delete"
                                variant="danger"
                                onClick={() => handleDelete(category.id)}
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
  )
}