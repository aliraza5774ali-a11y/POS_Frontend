import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  ActionButton,
  StatusAlert,
} from '../../components/layout/PageShell.jsx'
import { confirmAction } from '../../components/ui/ConfimDialog.jsx'
import { MdRefresh, MdEdit, MdDeleteOutline, MdPhoneIphone, MdPlace, MdPayments, MdMyLocation } from 'react-icons/md'
import usePermissions from '../../hooks/usePermissions' // adjust path if different
import {
  fetchCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  clearCustomersError,
} from '../../features/customer/customerSlice'

const PERMISSIONS = {
  READ: 'ACCESS.CUSTOMER_REGISTRATION.READ',
  CREATE: 'ACCESS.CUSTOMER_REGISTRATION.CREATE',
  UPDATE: 'ACCESS.CUSTOMERS_REGISTRATION.UPDATE',
  DELETE: 'ACCESS.CUSTOMERS_REGISTRATION.DELETE',
}

// Brand palette: primary teal, white secondary — matches ItemPage / Sales /
// PurchasePage / ExpenseHeadPage. Semantic colors (amber "editing" badge,
// rose delete/credit) stay as-is since they carry meaning, not brand color.
const PRIMARY = '#1ec2bc'
const PRIMARY_HOVER = '#18a29d'

const SECTION_ACCENT = 'bg-[#1ec2bc]'
const SECTION_HEADER_BG =
  'border-[#1ec2bc]/20 bg-[#1ec2bc]/5 dark:border-[#1ec2bc]/30 dark:bg-[#1ec2bc]/10'

function SectionCard({ title, children }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-2 shadow-sm transition-colors">
      <div className={`mb-2 flex items-center gap-2 rounded-md border px-2 py-1 ${SECTION_HEADER_BG}`}>
        <span className={`h-3 w-1 rounded-full ${SECTION_ACCENT}`} />
        <h3 className="text-[12px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-tight">{title}</h3>
      </div>
      {children}
    </div>
  )
}

function UserIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  )
}

function createEmptyForm() {
  return {
    customerName: '',
    address: '',
    mobileNumber: '',
    previousBalance: '',
    nearby: '',
    paymentMethod: 'Cash',
  }
}

const PAYMENT_METHODS = ['Cash', 'Card', 'JazzCash', 'EasyPaisa', 'Bank Transfer'];

// Small helper for consistent icon-prefixed inputs across the form
function IconInput({ icon: Icon, className = '', ...props }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
      <input
        {...props}
        className={`h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 pl-8 pr-2.5 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 ${className}`}
      />
    </div>
  )
}

export default function CustomerPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { can } = usePermissions()
  const {
    items: customers,
    loading,
    saving,
    error,
  } = useSelector((state) => state.customers)

  const canRead = can(PERMISSIONS.READ)
  const canCreate = can(PERMISSIONS.CREATE)
  const canUpdate = can(PERMISSIONS.UPDATE)
  const canDelete = can(PERMISSIONS.DELETE)

  const [form, setForm] = useState(createEmptyForm)
  const [editId, setEditId] = useState(null)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (canRead) dispatch(fetchCustomers())
  }, [dispatch, canRead])

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearCustomersError())
    }
  }, [error, dispatch])

  function validateForm() {
    if (!form.customerName.trim()) {
      const msg = 'Customer name is required.'
      setFormError(msg)
      toast.error(msg)
      return false
    }
    setFormError('')
    return true
  }

  function buildPayload() {
    return {
      customer_name: form.customerName.trim(),
      address: form.address.trim(),
      mobile_number: form.mobileNumber.trim(),
      previous_balance: parseFloat(form.previousBalance) || 0,
      nearby: form.nearby.trim(),
      payment_method: form.paymentMethod,
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validateForm()) return

    if (editId) {
      const result = await dispatch(updateCustomer({ id: editId, ...buildPayload() }))
      if (updateCustomer.fulfilled.match(result)) {
        toast.success('Customer updated successfully.')
        resetForm()
      }
    } else {
      const result = await dispatch(createCustomer(buildPayload()))
      if (createCustomer.fulfilled.match(result)) {
        toast.success('Customer created successfully.')
        resetForm()
      }
    }
  }

  async function handleDelete(id) {
    const confirmed = await confirmAction({
      title: 'Delete customer',
      message: 'This customer will be removed from the list. This action cannot be undone.',
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      type: 'danger',
    })
    if (!confirmed) return

    const result = await dispatch(deleteCustomer(id))
    if (deleteCustomer.fulfilled.match(result)) {
      if (editId === id) resetForm()
      toast.success('Customer deleted successfully.')
    }
  }

  function handleEdit(customer) {
    setEditId(customer.id)
    setForm({
      customerName: customer.customer_name || '',
      address: customer.address || '',
      mobileNumber: customer.mobile_number || '',
      previousBalance: customer.previous_balance || '',
      nearby: customer.nearby || '',
      paymentMethod: customer.payment_method || 'Cash',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleRowClick(customer) {
    navigate(`/customers/${customer.id}`)
  }

  function resetForm() {
    setEditId(null)
    setForm(createEmptyForm())
    setFormError('')
  }

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const inputCls = "h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"

  const balancePreview = parseFloat(form.previousBalance) || 0

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-md p-6 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            You don't have permission to view Customers.
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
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
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Customers</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Register and manage clients for detailed billing and history.</p>
        </div>

        {(canCreate || (editId && canUpdate)) && (
        <Card className="mx-auto max-w-5xl border-l-[6px] border-l-[#1ec2bc] p-3 mb-6 shadow-md">
          <SectionHeader
            title={editId ? 'Edit Customer' : 'Customer Registration'}
            description={editId ? `Updating record #${editId}` : 'Add a new client for billing and history tracking.'}
            icon={<UserIcon className="h-5 w-5 text-[#1ec2bc]" />}
            action={
              editId ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  Editing
                </span>
              ) : null
            }
          />

          <form onSubmit={handleSubmit} className="space-y-3">
            <StatusAlert message={formError} type="error" />

            <div className="grid gap-3 lg:grid-cols-2">
              <SectionCard title="Personal Details">
                <div className="grid gap-3">
                  <Field label="Customer Name" required>
                    <input
                      type="text"
                      value={form.customerName}
                      onChange={(e) => updateField('customerName', e.target.value)}
                      placeholder="Full name"
                      className={inputCls}
                      autoFocus
                    />
                  </Field>
                  <Field label="Mobile No / WhatsApp">
                    <IconInput
                      icon={MdPhoneIphone}
                      type="tel"
                      value={form.mobileNumber}
                      onChange={(e) => updateField('mobileNumber', e.target.value)}
                      placeholder="e.g. 0300-1234567"
                    />
                  </Field>
                  <Field label="Address">
                    <div className="relative">
                      <MdPlace className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                      <textarea
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        placeholder="Current residential or billing address"
                        className={`${inputCls} h-16 py-1.5 pl-8`}
                      />
                    </div>
                  </Field>
                </div>
              </SectionCard>

              <SectionCard title="Accounting & Area">
                <div className="grid gap-3">
                  <div>
                    <Field label="Opening Balance">
                      <div className="relative">
                        <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400 dark:text-slate-500">
                          PKR
                        </span>
                        <input
                          type="number"
                          value={form.previousBalance}
                          onChange={(e) => updateField('previousBalance', e.target.value)}
                          placeholder="0.00"
                          className={`${inputCls} pl-9 font-bold`}
                          style={{ color: PRIMARY_HOVER }}
                        />
                      </div>
                    </Field>
                    <p className="mt-1 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                      <span>Positive for debit, negative for credit</span>
                      {form.previousBalance !== '' && (
                        <span
                          className={`font-bold ${balancePreview >= 0 ? '' : 'text-rose-500'}`}
                          style={balancePreview >= 0 ? { color: PRIMARY_HOVER } : undefined}
                        >
                          {balancePreview >= 0 ? 'Owes' : 'Credit'} PKR {Math.abs(balancePreview).toLocaleString()}
                        </span>
                      )}
                    </p>
                  </div>
                  <Field label="Nearby Landmark">
                    <IconInput
                      icon={MdMyLocation}
                      type="text"
                      value={form.nearby}
                      onChange={(e) => updateField('nearby', e.target.value)}
                      placeholder="e.g. Near Metro Station"
                    />
                  </Field>
                  <Field label="Preferred Payment">
                    <div className="relative">
                      <MdPayments className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                      <select
                        value={form.paymentMethod}
                        onChange={(e) => updateField('paymentMethod', e.target.value)}
                        className={`${inputCls} pl-8 appearance-none`}
                      >
                        {PAYMENT_METHODS.map((method) => (
                          <option key={method} value={method}>{method}</option>
                        ))}
                      </select>
                    </div>
                  </Field>
                </div>
              </SectionCard>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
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
                className="inline-flex min-w-[120px] items-center justify-center rounded-xl bg-[#1ec2bc] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#18a29d] disabled:cursor-not-allowed disabled:opacity-60 shadow-sm shadow-[#1ec2bc]/20"
              >
                {saving ? 'Saving...' : editId ? 'Update Customer' : 'Save Customer'}
              </button>
            </div>
          </form>
        </Card>
        )}

        {/* Table — laid out to match ItemPage's table (icon badge + title +
           count on the left, actions on the right, same thead/tbody style) */}
        <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: PRIMARY }}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Customer Registry</h2>
                <p className="text-xs text-slate-400 dark:text-slate-500">{customers.length} registered clients</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => dispatch(fetchCustomers())}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <MdRefresh className="text-sm" /> Refresh
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex flex-col items-center gap-2 py-16">
                <span
                  className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 dark:border-slate-700"
                  style={{ borderTopColor: PRIMARY }}
                />
                <p className="text-sm text-slate-400 dark:text-slate-500">Loading customers...</p>
              </div>
            ) : (
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500">
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="px-3 py-3 font-semibold">Contact Details</th>
                    <th className="px-3 py-3 font-semibold">Address & Area</th>
                    <th className="px-3 py-3 text-right font-semibold">Total Bill</th>
                    <th className="px-3 py-3 text-right font-semibold">Balance</th>
                    {(canUpdate || canDelete) && (
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {customers.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => handleRowClick(c)}
                      className="group cursor-pointer text-slate-600 transition-colors hover:bg-slate-50/80 dark:text-slate-300 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-100">{c.customer_name}</td>
                      <td className="px-3 py-3">
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{c.mobile_number || '-'}</span>
                        <span className="block text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-tight">{c.payment_method}</span>
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {c.address ? <div className="max-w-[200px] truncate text-xs">{c.address}</div> : '-'}
                        {c.nearby && (
                          <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-tight" style={{ color: PRIMARY_HOVER }}>
                            Near: {c.nearby}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          PKR {(parseFloat(c.total_bill) || 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span
                          className="text-xs font-black"
                          style={parseFloat(c.previous_balance) > 0 ? { color: PRIMARY_HOVER } : undefined}
                        >
                          {!(parseFloat(c.previous_balance) > 0) && (
                            <span className="text-slate-700 dark:text-slate-300">
                              PKR {(parseFloat(c.previous_balance) || 0).toLocaleString()}
                            </span>
                          )}
                          {parseFloat(c.previous_balance) > 0 &&
                            `PKR ${(parseFloat(c.previous_balance) || 0).toLocaleString()}`}
                        </span>
                      </td>
                      {(canUpdate || canDelete) && (
                        <td className="px-5 py-3 text-right">
                          <div className="flex justify-end gap-2 opacity-80 transition-opacity group-hover:opacity-100">
                            {canUpdate && (
                              <ActionButton
                                icon={<MdEdit />}
                                label="Edit"
                                variant="outline"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleEdit(c)
                                }}
                              />
                            )}
                            {canDelete && (
                              <ActionButton
                                icon={<MdDeleteOutline />}
                                label="Delete"
                                variant="danger"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDelete(c.id)
                                }}
                              />
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td colSpan={(canUpdate || canDelete) ? 6 : 5} className="py-16 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <span
                            className="flex h-12 w-12 items-center justify-center rounded-full"
                            style={{ backgroundColor: '#1ec2bc1a', color: PRIMARY }}
                          >
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                            </svg>
                          </span>
                          <p className="text-sm text-slate-400 dark:text-slate-500">No customers added yet.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}