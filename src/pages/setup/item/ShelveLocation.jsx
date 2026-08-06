import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  ActionButton,
  TableState,
  StatusAlert,
} from '../../../components/layout/PageShell.jsx'
import { confirmAction } from '../../../components/ui/ConfimDialog.jsx'
import { MdRefresh, MdEdit, MdDeleteOutline } from 'react-icons/md'
import usePermissions from '../../../hooks/usePermissions' // adjust path to match your project
import {
  fetchShelves,
  createShelve,
  updateShelve,
  deleteShelve,
  clearShelveError,
} from '../../../features/itemShelve/itemShelveSlice'

function createEmptyForm() {
  return {
    shelf_name_code: '',
    description: '',
  }
}

export default function ItemShelvePage() {
  const dispatch = useDispatch()
  const { can, canAny } = usePermissions()

  const canRead = can('ACCESS.SHELVE_LOCATION.READ')
  const canCreate = can('ACCESS.SHELVE_LOCATION.CREATE')
  const canUpdate = can('ACCESS.SHELVE_LOCATION.UPDATE')
  const canDelete = can('ACCESS.SHELVE_LOCATION.DELETE')
  const canSeeActionsColumn = canAny(['ACCESS.SHELVE_LOCATION.UPDATE', 'ACCESS.SHELVE_LOCATION.DELETE'])

  const { items: shelves, loading, saving, error } = useSelector((state) => state.shelves)

  const [form, setForm] = useState(createEmptyForm)
  const [editId, setEditId] = useState(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (canRead) dispatch(fetchShelves())
  }, [dispatch, canRead])

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearShelveError())
    }
  }, [error, dispatch])

  function validateForm() {
    if (!form.shelf_name_code.trim()) {
      const msg = 'Shelf Name/Code is required.'
      setFormError(msg)
      toast.error(msg)
      return false
    }
    const codeTaken = shelves.some(
      (s) =>
        s.shelf_name_code.trim().toLowerCase() === form.shelf_name_code.trim().toLowerCase() &&
        s.id !== editId,
    )
    if (codeTaken) {
      const msg = 'A shelve location with that name/code already exists.'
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
      shelf_name_code: form.shelf_name_code.trim(),
      description: form.description.trim(),
    }

    if (editId) {
      const result = await dispatch(updateShelve({ id: editId, payload }))
      if (updateShelve.fulfilled.match(result)) {
        toast.success('Shelve location updated successfully.')
        resetForm()
        setIsFormOpen(false)
      }
    } else {
      const result = await dispatch(createShelve(payload))
      if (createShelve.fulfilled.match(result)) {
        toast.success('Shelve location created successfully.')
        resetForm()
        setIsFormOpen(false)
      }
    }
  }

  async function handleDelete(id) {
    const confirmed = await confirmAction({
      title: 'Delete shelve location',
      message: 'This shelve location will be removed from the list. This action cannot be undone.',
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      type: 'danger',
    })
    if (!confirmed) return

    const result = await dispatch(deleteShelve(id))
    if (deleteShelve.fulfilled.match(result)) {
      if (editId === id) resetForm()
      toast.success('Shelve location deleted successfully.')
    }
  }

  function handleEdit(shelf) {
    setEditId(shelf.id)
    setForm({
      shelf_name_code: shelf.shelf_name_code || '',
      description: shelf.description || '',
    })
    setIsFormOpen(true)
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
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
        {/* Top Action Bar */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Shelve Locations</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create and manage warehouse or display locations for products.
            </p>
          </div>
          {canCreate && (
            <button
              onClick={() => {
                if (isFormOpen && editId) {
                  resetForm()
                } else {
                  setIsFormOpen(!isFormOpen)
                  if (!isFormOpen) resetForm()
                }
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition duration-300 shadow-sm ${
                isFormOpen
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  : 'bg-teal-600 text-white hover:bg-teal-700 hover:shadow-teal-100'
              }`}
            >
              {isFormOpen ? (
                <>
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Close Form
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                  Add New Shelve
                </>
              )}
            </button>
          )}
        </div>

        {/* Collapsible Form */}
        <AnimatePresence>
          {isFormOpen && (canCreate || (editId && canUpdate)) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="overflow-hidden"
            >
              <Card className="border-l-[6px] border-l-teal-500 p-3 mb-6">
                <SectionHeader
                  title={editId ? 'Edit Shelve Location' : 'New Shelve Location'}
                  description="Identify where physical inventory is stored (e.g., A1-04, Rack 22)."
                  icon={<MapPinIcon className="h-5 w-5" />}
                />

                <form onSubmit={handleSubmit} className="space-y-3">
                  <StatusAlert message={formError} type="error" />

                  <div className="grid gap-2 md:grid-cols-[280px_minmax(0,420px)]">
                    <div>
                      <Field label="Shelf Name/Code" required>
                        <input
                          type="text"
                          value={form.shelf_name_code}
                          onChange={(event) => setForm((current) => ({ ...current, shelf_name_code: event.target.value }))}
                          placeholder="Enter shelf code"
                          className="h-8 w-full max-w-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                        />
                      </Field>
                      <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                        Example: A1-Top, Showcase 3
                      </p>
                    </div>

                    <div>
                      <Field label="Description">
                        <textarea
                          rows={2}
                          value={form.description}
                          onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                          placeholder="Short description"
                          className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[12px] text-slate-700 dark:text-slate-200 outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
                        />
                      </Field>
                      <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                        Optional details about the location zone.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-w-[120px] items-center justify-center rounded-xl bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : editId ? 'Update' : 'Add'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetForm()
                        setIsFormOpen(false)
                      }}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 transition hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* List card */}
        <Card className="p-0 overflow-hidden">
          <SectionHeader
            title="Shelve Locations List"
            description={`${shelves.length} mapped locations`}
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
            <TableState message="Loading shelve locations..." />
          ) : shelves.length === 0 ? (
            <TableState message="No shelve locations added yet." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800">
                <thead className="bg-slate-50/50 dark:bg-slate-800/50">
                  <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-teal-400">
                    <th className="px-5 py-3 w-12">#</th>
                    <th className="px-5 py-3">Location Details</th>
                    {canSeeActionsColumn && <th className="px-5 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {shelves.map((shelf, index) => (
                    <motion.tr
                      key={shelf.id ?? index}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="group transition-colors hover:bg-teal-50/30 dark:hover:bg-teal-900/10"
                    >
                      <td className="px-5 py-4 text-[11px] text-slate-400 font-mono">{index + 1}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
                            {shelf.shelf_name_code}
                          </span>
                          {shelf.description && (
                            <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                              {shelf.description}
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
                                onClick={() => handleEdit(shelf)}
                              />
                            )}
                            {canDelete && (
                              <ActionButton
                                icon={<MdDeleteOutline />}
                                label="Delete"
                                variant="danger"
                                onClick={() => handleDelete(shelf.id)}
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

function MapPinIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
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