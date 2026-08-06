import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Card, PageShell, SectionHeader, ActionButton } from '../../components/layout/PageShell.jsx'
import { MdArrowBack, MdEdit } from 'react-icons/md'
import usePermissions from '../../hooks/usePermissions' // adjust path if different
import {
  fetchCustomerById,
  clearSelectedCustomer,
} from '../../features/customer/customerSlice'

const PERMISSIONS = {
  READ: 'ACCESS.CUSTOMERS.READ',
}

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 py-2">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {label}
      </span>
      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
        {value || '-'}
      </span>
    </div>
  )
}

export default function CustomerDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { can } = usePermissions()
  const canRead = can(PERMISSIONS.READ)

  const { selectedCustomer: customer, selectedLoading: loading } = useSelector(
    (state) => state.customers
  )

  useEffect(() => {
    if (canRead && id) dispatch(fetchCustomerById(id))
    return () => dispatch(clearSelectedCustomer())
  }, [dispatch, canRead, id])

  if (!canRead) {
    return (
      <PageShell>
        <Card className="mx-auto max-w-md p-6 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            You don't have permission to view customer details.
          </p>
        </Card>
      </PageShell>
    )
  }

  return (
    <PageShell>
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-teal-600 dark:text-slate-400"
        >
          <MdArrowBack /> Back to customers
        </button>

        {loading ? (
          <Card className="mx-auto max-w-3xl p-6 text-center text-sm text-slate-400">
            Loading customer...
          </Card>
        ) : !customer ? (
          <Card className="mx-auto max-w-3xl p-6 text-center text-sm text-slate-400">
            Customer not found.
          </Card>
        ) : (
          <>
            <Card className="mx-auto max-w-3xl border-l-[6px] border-l-teal-500 p-4">
              <SectionHeader
                title={customer.customer_name}
                description={`Customer #${customer.id}`}
                action={
                  <ActionButton
                    icon={<MdEdit />}
                    label="Edit in list"
                    variant="outline"
                    onClick={() => navigate('/customers')}
                  />
                }
              />

              <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                <InfoRow label="Mobile / WhatsApp" value={customer.mobile_number} />
                <InfoRow label="Preferred Payment" value={customer.payment_method} />
                <InfoRow label="Address" value={customer.address} />
                <InfoRow label="Nearby Landmark" value={customer.nearby} />
              </div>
            </Card>

            <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
              <Card className="p-4 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Bill
                </p>
                <p className="mt-1 text-2xl font-black text-teal-600 dark:text-teal-400">
                  PKR {(parseFloat(customer.total_bill) || 0).toLocaleString()}
                </p>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Outstanding Balance
                </p>
                <p className="mt-1 text-2xl font-black text-slate-800 dark:text-slate-200">
                  PKR {(parseFloat(customer.previous_balance) || 0).toLocaleString()}
                </p>
              </Card>
            </div>

            {/* Sales/payment history table would go here once that endpoint
                exists — e.g. GET /customers/:id/sales — same slice pattern,
                new thunk, new list rendered below. */}
          </>
        )}
      </div>
    </PageShell>
  )
}