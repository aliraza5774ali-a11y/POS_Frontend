import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { motion } from 'framer-motion'
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  ActionButton,
  StatusChip,
  TableState,
  StatusAlert,
} from '../../../components/layout/PageShell.jsx'
import { MdRefresh, MdEdit, MdDeleteOutline } from 'react-icons/md'
import { confirmAction } from '../../../components/ui/ConfimDialog.jsx'
import { RowActions } from '../../../components/ui/DataTable.jsx'
import usePermissions from '../../../hooks/usePermissions' // adjust path to match your project
import {
  fetchItemTypes,
  createItemType,
  updateItemType,
  deleteItemType,
  clearItemTypeError,
} from '../../../features/itemType/itemTypeSlice.js'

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
          enabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
            enabled ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}

function createEmptyForm() {
  return {
    type_name: '',
    description: '',
    is_enable: true,
  }
}

export default function ItemTypePage() {
  const dispatch = useDispatch()
  const { can, canAny } = usePermissions()

  const canRead = can('ACCESS.ITEM_TYPE.READ')
  const canCreate = can('ACCESS.ITEM_TYPE.CREATE')
  const canUpdate = can('ACCESS.ITEM_TYPE.UPDATE')
  const canDelete = can('ACCESS.ITEM_TYPE.DELETE')
  const canSeeActionsColumn = canAny(['ACCESS.ITEM_TYPE.UPDATE', 'ACCESS.ITEM_TYPE.DELETE'])

  const { items: itemTypes, loading, saving, error } = useSelector((state) => state.itemTypes)

  const [form, setForm] = useState(createEmptyForm)
  const [editId, setEditId] = useState(null)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (canRead) dispatch(fetchItemTypes())
  }, [dispatch, canRead])

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearItemTypeError())
    }
  }, [error, dispatch])

  function validateForm() {
    if (!form.type_name.trim()) {
      const msg = 'Item type name is required.'
      setFormError(msg)
      toast.error(msg)
      return false
    }
    const nameTaken = itemTypes.some(
      (t) =>
        t.type_name.trim().toLowerCase() === form.type_name.trim().toLowerCase() &&
        t.id !== editId,
    )
    if (nameTaken) {
      const msg = 'An item type with that name already exists.'
      setFormError(msg)
      toast.error(msg)
      return false
    }
    setFormError('')
    return true
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validateForm()) return

    const payload = {
      type_name: form.type_name.trim(),
      description: form.description.trim(),
      is_enable: form.is_enable ? 1 : 0,
    }

    if (editId) {
      const result = await dispatch(updateItemType({ id: editId, payload }))
      if (updateItemType.fulfilled.match(result)) {
        toast.success('Item type updated successfully.')
        resetForm()
      }
    } else {
      const result = await dispatch(createItemType(payload))
      if (createItemType.fulfilled.match(result)) {
        toast.success('Item type created successfully.')
        resetForm()
      }
    }
  }

  async function handleDelete(id) {
    const confirmed = await confirmAction({
      title: 'Delete item type',
      message: 'This item type will be removed from the list. This action cannot be undone.',
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      type: 'danger',
    })
    if (!confirmed) return

    const result = await dispatch(deleteItemType(id))
    if (deleteItemType.fulfilled.match(result)) {
      if (editId === id) resetForm()
      toast.success('Item type deleted successfully.')
    }
  }

  function handleEdit(itemType) {
    setEditId(itemType.id)
    setForm({
      type_name: itemType.type_name ?? '',
      description: itemType.description ?? '',
      is_enable: itemType.is_enable === 1 || itemType.is_enable === true,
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
        <StatusAlert message="You don't have permission to view this page." type="error" />
      </PageShell>
    )
  }

  return (
    <PageShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Item Type Setup</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Define and manage different types of items in your inventory.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {(canCreate || (editId && canUpdate)) && (
            <div className="lg:col-span-4">
              <Card className="border-l-[6px] border-l-teal-500 p-4">
                <SectionHeader
                  title={editId ? 'Edit Item Type' : 'New Item Type'}
                  description="Item type stays separate from category and subcategory classification."
                  icon={<ItemTypeIcon className="h-5 w-5" />}
                />

                <form onSubmit={handleSubmit} className="space-y-3 mt-3">
                  <StatusAlert message={formError} type="error" />

                  <Field label="Item type name" required>
                    <input
                      type="text"
                      value={form.type_name ?? ''}
                      onChange={(event) => setForm((current) => ({ ...current, type_name: event.target.value }))}
                      placeholder="Enter item type name"
                      className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                    />
                  </Field>
                  <p className="-mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                    Example: Product, Service, Bundle
                  </p>

                  <Field label="Description">
                    <textarea
                      rows={2}
                      value={form.description ?? ''}
                      onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                      placeholder="Short description"
                      className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                    />
                  </Field>

                  <Toggle
                    enabled={form.is_enable}
                    onChange={(value) => setForm((current) => ({ ...current, is_enable: value }))}
                    label="Enable item type"
                    description="Enabled item types can be used by frontend POS setup forms."
                  />

                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-w-[100px] items-center justify-center rounded-xl bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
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
            </div>
          )}

          {/* List card */}
          <div className={canCreate || (editId && canUpdate) ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <Card className="p-0 overflow-hidden">
              <SectionHeader
                title="Item type list"
                description={`${itemTypes.length} item types configured`}
                icon={<ListIcon className="h-5 w-5" />}
                action={
                  <ActionButton
                    icon={<MdRefresh />}
                    label="Refresh"
                    variant="outline"
                    onClick={() => dispatch(fetchItemTypes())}
                  />
                }
              />

              {loading ? (
                <TableState message="Loading item types..." />
              ) : itemTypes.length === 0 ? (
                <TableState message="No item types added yet." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                    <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                      <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-teal-400">
                        <th className="px-5 py-3 w-12">#</th>
                        <th className="px-5 py-3">Type Details</th>
                        <th className="px-5 py-3">Status</th>
                        {canSeeActionsColumn && <th className="px-5 py-3 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900">
                      {itemTypes.map((itemType, index) => (
                        <motion.tr
                          key={itemType.id ?? index}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="group transition-colors hover:bg-teal-50/30 dark:hover:bg-teal-900/10"
                        >
                          <td className="px-5 py-4 text-[11px] text-slate-400 font-mono">{index + 1}</td>
                          <td className="px-5 py-4">
                            <div className="flex flex-col">
                              <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                                {itemType.type_name}
                              </span>
                              {itemType.description && (
                                <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                                  {itemType.description}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <StatusChip
                              label={itemType.is_enable === 1 || itemType.is_enable === true ? 'Enabled' : 'Disabled'}
                              tone={itemType.is_enable === 1 || itemType.is_enable === true ? 'emerald' : 'rose'}
                            />
                          </td>
                          {canSeeActionsColumn && (
                            <td className="px-5 py-4 text-right">
                              <RowActions
                                onEdit={canUpdate ? () => handleEdit(itemType) : undefined}
                                onDelete={canDelete ? () => handleDelete(itemType.id) : undefined}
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
  )
}

function ItemTypeIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
    </svg>
  )
}

function ListIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  )
}