import { useState, useMemo, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  MdAdd,
  MdClose,
  MdRefresh,
  MdEventAvailable,
  MdHistory,
  MdSearch,
  MdEdit,
  MdDeleteOutline,
  MdPayment,
  MdCheckCircle,
  MdCancel,
  MdPrint,
} from "react-icons/md";
import {
  fetchBookings,
  fetchBookingById,
  createBooking,
  updateBooking,
  deleteBooking,
  completeBooking,
  rejectBooking,
} from "../../features/booking/bookingSlice";
import { fetchPaymentsByBooking, createPayment, clearPayments } from "../../features/bookingPayment/bookingPaymentSlice";
import { fetchCustomers } from "../../features/customer/customerSlice";
import { fetchItems } from "../../features/items/itemsSlice";
import { fetchCategories } from "../../features/category/categorySlice";
import { fetchBusinessUnits } from "../../features/businessUnit/businessUnitSlice";
import usePermissions from "../../hooks/usePermissions";

const PRIMARY = "#1ec2bc";
const PRIMARY_HOVER = "#18a29d";

function createEmptyRow() {
  return { id: Date.now() + Math.random(), category_id: "", item_id: "", price: "", quantity: 1, total: 0 };
}

function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 p-5 ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-sm font-semibold text-slate-800">{title}</h2>}
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

function SectionCard({ title, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition-colors">
      <div className="mb-2 flex items-center gap-2 rounded-md border border-[#1ec2bc]/20 bg-[#1ec2bc]/5 px-2 py-1">
        <span className="h-3 w-1 rounded-full" style={{ backgroundColor: PRIMARY }} />
        <h3 className="text-[12px] font-bold uppercase tracking-tight text-slate-800">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Field({ label, required, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[11px] font-medium text-slate-500">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function SelectInput({ value, onChange, options, placeholder, disabled }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-[11px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 disabled:bg-slate-50 disabled:text-slate-400 [color-scheme:light]"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function StatusChip({ label, tone }) {
  const styles = {
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
    teal: "bg-[#1ec2bc]/10 text-[#149490]",
    slate: "bg-slate-100 text-slate-500",
  };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[tone] || styles.slate}`}>{label}</span>;
}

function StatCard({ label, value, sub }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <div className="mt-2 flex items-baseline gap-2">
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        {sub && <span className="text-xs font-semibold text-emerald-500">{sub}</span>}
      </div>
    </div>
  );
}

function StatusPill({ label, tone }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
    slate: "bg-slate-100 text-slate-500",
    indigo: "bg-indigo-50 text-indigo-600",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${tones[tone] || tones.slate}`}>
      {label}
    </span>
  );
}

function normalizeBooking(b) {
  const paid = b.actual_paid !== undefined ? Number(b.actual_paid) : Number(b.paid) || 0;
  const toBePaid =
    b.actual_to_be_paid !== undefined ? Number(b.actual_to_be_paid) : Number(b.to_be_paid) || 0;
  return {
    ...b,
    payable: Number(b.payable) || 0,
    paid,
    to_be_paid: Math.max(0, toBePaid),
    sub_total: Number(b.sub_total) || 0,
    discount: Number(b.discount) || 0,
    mobile_number: b.mobile_number || "",
  };
}

export default function Bookings() {
  const dispatch = useDispatch();
  const { can } = usePermissions();

  const canCreate = can("ACCESS.BOOKINGS.CREATE");
  const canRead = can("ACCESS.BOOKINGS.READ");
  const canUpdate = can("ACCESS.BOOKINGS.UPDATE");
  const canDelete = can("ACCESS.BOOKINGS.DELETE");
  const canPrint = can("ACCESS.BOOKINGS.PRINT");

  const { items: bookingsFromStore, loading, selectedBooking } = useSelector((state) => state.bookings);
  const bookingsRecord = useMemo(() => bookingsFromStore.map(normalizeBooking), [bookingsFromStore]);

  const { items: customerDirectory } = useSelector((state) => state.customers);
  const { items: itemDirectory } = useSelector((state) => state.items);
  const { items: categories } = useSelector((state) => state.categories);
  const { items: businessUnits } = useSelector((state) => state.businessUnits);
  const { items: bookingPayments } = useSelector((state) => state.payments);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [selected, setSelected] = useState([]);

  const [mobileNumber, setMobileNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerId, setCustomerId] = useState(null);
  const [businessUnitId, setBusinessUnitId] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [invoiceItems, setInvoiceItems] = useState([createEmptyRow()]);
  const [discount, setDiscount] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [givenAmount, setGivenAmount] = useState("");

  const [paymentModalBookingId, setPaymentModalBookingId] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentRemarks, setPaymentRemarks] = useState("");

  useEffect(() => {
    if (canRead) {
      dispatch(fetchBookings());
      dispatch(fetchCustomers());
      dispatch(fetchItems());
      dispatch(fetchCategories());
      dispatch(fetchBusinessUnits());
    }
  }, [dispatch, canRead]);

  useEffect(() => {
    if (!selectedBooking || selectedBooking.id !== editId) return;

    setCustomerId(selectedBooking.customer_id ?? null);
    setCustomerName(selectedBooking.customer_name || "");
    setMobileNumber(selectedBooking.mobile_number || "");
    setBusinessUnitId(selectedBooking.business_unit_id || "");
    setBookingDate(selectedBooking.booking_date || "");
    setBookingTime(selectedBooking.booking_time || "");
    setDiscount(selectedBooking.discount || "");

    const rows = (selectedBooking.items || []).map((it) => {
      const dbItem = itemDirectory.find((i) => i.id === it.item_id);
      return {
        id: Date.now() + Math.random(),
        category_id: dbItem ? dbItem.item_category_id : "",
        item_id: it.item_id,
        price: Number(it.unit_price),
        quantity: it.qty,
        total: Number(it.total_price),
      };
    });
    setInvoiceItems(rows.length ? rows : [createEmptyRow()]);
  }, [selectedBooking, editId, itemDirectory]);

  const matchingCustomers = useMemo(() => {
    const q = customerName.trim().toLowerCase();
    if (q.length < 2) return [];
    return customerDirectory.filter(
      (c) => c.customer_name.toLowerCase().includes(q) || c.mobile_number.includes(q)
    );
  }, [customerName, customerDirectory]);

  const subTotal = useMemo(
    () => invoiceItems.reduce((sum, r) => sum + (Number(r.total) || 0), 0),
    [invoiceItems]
  );
  const payable = Math.max(0, subTotal - (Number(discount) || 0));

  const actualPaidFromPayments = useMemo(
    () => bookingPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [bookingPayments]
  );

  const addRow = () => setInvoiceItems((p) => [...p, createEmptyRow()]);
  const removeRow = (id) =>
    invoiceItems.length > 1 && setInvoiceItems((p) => p.filter((r) => r.id !== id));

  const updateRow = (id, field, value) => {
    setInvoiceItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const next = { ...row, [field]: value };
        if (field === "item_id" && value) {
          const found = itemDirectory.find((i) => String(i.id) === String(value));
          if (found) next.price = found.sale_price;
        }
        if (field === "category_id") {
          next.item_id = "";
          next.price = "";
        }
        next.total = (Number(next.price) || 0) * (Number(next.quantity) || 0);
        return next;
      })
    );
  };

  const resetForm = () => {
    setEditId(null);
    setMobileNumber("");
    setCustomerName("");
    setCustomerId(null);
    setBusinessUnitId("");
    setBookingDate("");
    setBookingTime("");
    setInvoiceItems([createEmptyRow()]);
    setDiscount("");
    setGivenAmount("");
    dispatch(clearPayments());
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!mobileNumber || !customerName) return;

    if (editId) {
      dispatch(
        updateBooking({
          id: editId,
          customer_id: customerId,
          booking_date: bookingDate,
          booking_time: bookingTime,
          discount: Number(discount) || 0,
        })
      );
    } else {
      const payload = {
        customer_id: customerId || null,
        business_unit_id: businessUnitId,
        booking_date: bookingDate,
        booking_time: bookingTime,
        discount: Number(discount) || 0,
        payment_method: "cash",
        initial_payment: Number(givenAmount) || 0,
        items: invoiceItems
          .filter((r) => r.item_id)
          .map((r) => ({
            item_id: Number(r.item_id),
            qty: Number(r.quantity),
            unit_price: Number(r.price) || undefined,
          })),
      };
      dispatch(createBooking(payload));
    }

    resetForm();
    setShowForm(false);
  };

  const handleEdit = (rec) => {
    setEditId(rec.id);
    dispatch(fetchBookingById(rec.id));
    dispatch(fetchPaymentsByBooking(rec.id));
    setShowForm(true);
  };

  const handleDelete = (id) => {
    dispatch(deleteBooking(id));
    setSelected((prev) => prev.filter((s) => s !== id));
  };

  const handleComplete = (id) => dispatch(completeBooking(id));
  const handleReject = (id) => dispatch(rejectBooking(id));

  const handlePrint = () => window.print();

  const openPaymentModal = (bookingId) => {
    setPaymentModalBookingId(bookingId);
    dispatch(fetchPaymentsByBooking(bookingId));
  };

  const closePaymentModal = () => {
    setPaymentModalBookingId(null);
    setPaymentAmount("");
    setPaymentRemarks("");
    dispatch(clearPayments());
  };

  const handleAddPayment = () => {
    if (!paymentAmount || !paymentModalBookingId) return;
    const booking = bookingsRecord.find((b) => b.id === paymentModalBookingId);
    dispatch(
      createPayment({
        booking_id: paymentModalBookingId,
        customer_id: booking?.customer_id ?? null,
        amount: Number(paymentAmount),
        payment_method: paymentMethod,
        remarks: paymentRemarks,
      })
    )
      .unwrap()
      .then(() => {
        dispatch(fetchBookings());
        dispatch(fetchPaymentsByBooking(paymentModalBookingId));
        setPaymentAmount("");
        setPaymentRemarks("");
      })
      .catch((err) => alert(err));
  };

  const toggleSelect = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));

  const toggleSelectAll = () =>
    setSelected(selected.length === bookingsRecord.length ? [] : bookingsRecord.map((b) => b.id));

  const totalRevenue = bookingsRecord.reduce((s, b) => s + b.paid, 0);
  const totalDue = bookingsRecord.reduce((s, b) => s + b.to_be_paid, 0);

  if (!canRead) {
    return (
      <div className="min-h-screen w-full bg-slate-50 text-slate-900">
        <main className="mx-auto w-full max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
            You don't have permission to view this page.
          </div>
        </main>
      </div>
    );
  }

  const bookingInPaymentModal = bookingsRecord.find((b) => b.id === paymentModalBookingId);
  const modalRemaining = bookingInPaymentModal
    ? Math.max(0, bookingInPaymentModal.payable - actualPaidFromPayments)
    : 0;

  const editActualPaid =
    selectedBooking?.actual_paid !== undefined ? Number(selectedBooking.actual_paid) : actualPaidFromPayments;
  const editRemaining = selectedBooking
    ? Math.max(0, (Number(selectedBooking.payable) || 0) - editActualPaid)
    : 0;

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900">
      <main className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Bookings</h1>
            <p className="text-sm text-slate-400">Record advance orders and booking deposits.</p>
          </div>
          {!showForm && canCreate && (
            <button
              onClick={() => {
                setShowForm(true);
                resetForm();
              }}
              className="flex items-center gap-1.5 rounded-lg bg-[#1ec2bc] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#18a29d]"
            >
              <MdAdd className="text-base" /> New Booking
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total Bookings" value={bookingsRecord.length} />
          <StatCard label="Revenue Collected" value={`PKR ${totalRevenue.toLocaleString()}`} sub="+ live" />
          <StatCard label="Outstanding Due" value={`PKR ${totalDue.toLocaleString()}`} />
          <StatCard
            label="Completed"
            value={bookingsRecord.filter((b) => b.booking_status === "Completed").length}
          />
        </div>

        {showForm && (
          <Card
            title={editId ? "Edit Booking" : "New Advance Booking"}
            subtitle="Record advance orders and booking deposits."
            action={
              <button
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50"
              >
                <MdClose className="text-sm" /> Close
              </button>
            }
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <SectionCard title="Customer & Booking Info">
                <div className="grid grid-cols-1 gap-4 py-1 sm:grid-cols-5">
                  <Field label="Customer Name" required>
                    <div className="relative">
                      <input
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          setShowDropdown(e.target.value.length >= 2);
                        }}
                        onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
                        placeholder="Full name"
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                      />
                      {showDropdown && matchingCustomers.length > 0 && (
                        <ul className="absolute z-20 mt-1 w-full rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                          {matchingCustomers.map((c) => (
                            <li
                              key={c.id}
                              onClick={() => {
                                setCustomerName(c.customer_name);
                                setMobileNumber(c.mobile_number);
                                setCustomerId(c.id);
                                setShowDropdown(false);
                              }}
                              className="cursor-pointer px-3 py-1.5 text-sm hover:bg-[#1ec2bc]/10"
                            >
                              {c.customer_name} <span className="text-xs text-slate-400">{c.mobile_number}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </Field>

                  <Field label="Mobile Number" required>
                    <div className="relative">
                      <input
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="03xx-xxxxxxx"
                        className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 pr-8 text-[12px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                      />
                      <MdSearch className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-slate-400" />
                    </div>
                  </Field>

                  <Field label="Business Unit" required>
                    <SelectInput
                      value={businessUnitId}
                      onChange={setBusinessUnitId}
                      disabled={!!editId}
                      options={businessUnits.map((u) => ({ value: u.id, label: u.business_name }))}
                      placeholder="Select business unit"
                    />
                  </Field>

                  <Field label="Booking Date" required>
                    <input
                      type="date"
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                    />
                  </Field>

                  <Field label="Time" required>
                    <input
                      type="time"
                      value={bookingTime}
                      onChange={(e) => setBookingTime(e.target.value)}
                      className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                    />
                  </Field>
                </div>
              </SectionCard>

              <SectionCard title="Booked Items">
                <div className="space-y-2">
                  <div className="hidden grid-cols-[1fr_1fr_90px_80px_120px_40px] gap-2 px-1 sm:grid text-[9px] font-bold uppercase tracking-[0.18em] text-[#1ec2bc]/80">
                    <div>Category</div>
                    <div>Product</div>
                    <div>Price</div>
                    <div className="text-center">Qty</div>
                    <div className="text-right">Total</div>
                    <div />
                  </div>

                  {invoiceItems.map((row) => {
                    const availableItems = itemDirectory.filter(
                      (i) => String(i.item_category_id) === String(row.category_id)
                    );
                    return (
                      <div
                        key={row.id}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-2 sm:grid-cols-[1fr_1fr_90px_80px_120px_40px] sm:border-0 sm:bg-transparent sm:p-0"
                      >
                        <SelectInput
                          value={row.category_id}
                          onChange={(v) => updateRow(row.id, "category_id", v)}
                          options={categories.map((c) => ({ value: c.id, label: c.category_name }))}
                          placeholder="Category"
                          disabled={!!editId}
                        />
                        <SelectInput
                          value={row.item_id}
                          onChange={(v) => updateRow(row.id, "item_id", v)}
                          disabled={!!editId || !row.category_id}
                          options={availableItems.map((i) => ({ value: i.id, label: i.item_name }))}
                          placeholder="Select item"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={row.price}
                          onChange={(e) => updateRow(row.id, "price", e.target.value)}
                          placeholder="Price"
                          disabled={!!editId}
                          className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right text-[11px] text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 disabled:bg-slate-50"
                        />
                        <input
                          type="number"
                          min="1"
                          value={row.quantity}
                          onChange={(e) => updateRow(row.id, "quantity", e.target.value)}
                          disabled={!!editId}
                          className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-center text-[11px] font-bold text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 disabled:bg-slate-50"
                        />
                        <div className="flex h-9 items-center justify-end rounded-md bg-white px-2 text-[11px] font-black text-slate-800 ring-1 ring-slate-200/70">
                          PKR {(Number(row.total) || 0).toLocaleString()}
                        </div>
                        {!editId ? (
                          <button
                            type="button"
                            onClick={() => removeRow(row.id)}
                            className="flex h-9 w-9 items-center justify-center justify-self-end rounded-lg text-rose-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <MdDeleteOutline className="text-base" />
                          </button>
                        ) : (
                          <div />
                        )}
                      </div>
                    );
                  })}

                  {!editId && (
                    <button
                      type="button"
                      onClick={addRow}
                      className="group inline-flex items-center gap-2 rounded-xl border border-[#1ec2bc]/30 bg-[#1ec2bc]/10 px-4 py-2 text-[12px] font-bold text-[#149490] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#1ec2bc]/20"
                    >
                      <MdAdd className="h-4 w-4 transition duration-300 group-hover:rotate-90" /> Add Line
                    </button>
                  )}
                </div>
              </SectionCard>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <SectionCard title="Payment Summary">
                  <div className="space-y-3 py-1 text-sm">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Sub-Total</span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-800">
                        PKR {subTotal.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                      <span className="flex-1 text-slate-500">Discount</span>
                      <input
                        type="number"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                        placeholder="0.00"
                        className="h-9 w-full rounded border border-slate-300 px-2 text-right text-[12px] text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 sm:w-32"
                      />
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                      <span className="font-bold text-slate-700">NET PAYABLE</span>
                      <span className="font-mono text-xl font-black" style={{ color: PRIMARY }}>
                        PKR {payable.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard title="Cash Settlement">
                  <div className="space-y-4 py-1">
                    {editId ? (
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-500">Paid so far</span>
                          <span className="font-bold text-emerald-600">PKR {editActualPaid.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-500">Remaining</span>
                          <span className="font-bold text-rose-500">PKR {editRemaining.toLocaleString()}</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          Amount Paid Now
                        </p>
                        <input
                          type="number"
                          value={givenAmount}
                          onChange={(e) => setGivenAmount(e.target.value)}
                          placeholder="0.00"
                          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-black text-emerald-700 outline-none transition focus:border-emerald-500 focus:bg-white"
                        />
                        <div
                          className={`flex items-center justify-between rounded-xl border-2 p-3 ${
                            Math.max(0, payable - (Number(givenAmount) || 0)) <= 0
                              ? "border-emerald-100 bg-emerald-50"
                              : Number(givenAmount) > 0
                              ? "border-amber-100 bg-amber-50"
                              : "border-rose-100 bg-rose-50"
                          }`}
                        >
                          <span
                            className={`text-[11px] font-black uppercase tracking-widest ${
                              Math.max(0, payable - (Number(givenAmount) || 0)) <= 0
                                ? "text-emerald-700"
                                : Number(givenAmount) > 0
                                ? "text-amber-700"
                                : "text-rose-700"
                            }`}
                          >
                            {Math.max(0, payable - (Number(givenAmount) || 0)) <= 0
                              ? "Fully paid"
                              : Number(givenAmount) > 0
                              ? "Partial — due"
                              : "Unpaid"}
                          </span>
                          <span
                            className={`font-mono text-lg font-black ${
                              Math.max(0, payable - (Number(givenAmount) || 0)) <= 0
                                ? "text-emerald-600"
                                : Number(givenAmount) > 0
                                ? "text-amber-600"
                                : "text-rose-600"
                            }`}
                          >
                            PKR {Math.max(0, payable - (Number(givenAmount) || 0)).toLocaleString()}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </SectionCard>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                  className="rounded-xl px-6 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100"
                >
                  {editId ? "Cancel edit" : "Discard"}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1ec2bc] px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#1ec2bc]/20 transition hover:bg-[#18a29d] sm:px-10"
                >
                  <MdEventAvailable className="h-5 w-5" />
                  {editId ? "Update Booking" : "Save Booking"}
                </button>
              </div>
            </form>
          </Card>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg text-white" style={{ backgroundColor: PRIMARY }}>
                <MdHistory className="text-base" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-800">Recent Bookings</h2>
                <p className="text-xs text-slate-400">
                  {bookingsRecord.length} {bookingsRecord.length === 1 ? "record" : "records"} with payment and status info
                </p>
              </div>
            </div>
            <button
              onClick={() => dispatch(fetchBookings())}
              className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
            >
              <MdRefresh className="text-sm" /> Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex flex-col items-center gap-2 py-16">
                <span
                  className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200"
                  style={{ borderTopColor: PRIMARY }}
                />
                <p className="text-sm text-slate-400">Loading bookings...</p>
              </div>
            ) : (
              <table className="w-full min-w-[960px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="w-10 px-5 py-3 font-semibold">
                      <input
                        type="checkbox"
                        checked={selected.length === bookingsRecord.length && bookingsRecord.length > 0}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded border-slate-300 text-[#1ec2bc] focus:ring-[#1ec2bc]"
                      />
                    </th>
                    <th className="px-3 py-3 font-semibold">Booking ID</th>
                    <th className="px-3 py-3 font-semibold">Customer</th>
                    <th className="px-3 py-3 font-semibold">Date &amp; Time</th>
                    <th className="px-3 py-3 text-right font-semibold">Payable</th>
                    <th className="px-3 py-3 text-right font-semibold">Paid</th>
                    <th className="px-3 py-3 text-right font-semibold">Due</th>
                    <th className="px-3 py-3 text-center font-semibold">Payment</th>
                    <th className="px-3 py-3 text-center font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookingsRecord.map((s, index) => {
                    const payTone =
                      s.payment_status === "Paid" ? "emerald" : s.payment_status === "Partial" ? "amber" : "rose";
                    const bkTone =
                      s.booking_status === "Completed"
                        ? "emerald"
                        : s.booking_status === "Rejected"
                        ? "rose"
                        : "slate";
                    const isPending = s.booking_status === "Pending";

                    return (
                      <tr
                        key={s.id}
                        className="group text-slate-600 transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-3 font-mono text-xs text-slate-400">
                          <input
                            type="checkbox"
                            checked={selected.includes(s.id)}
                            onChange={() => toggleSelect(s.id)}
                            className="h-4 w-4 rounded border-slate-300 text-[#1ec2bc] focus:ring-[#1ec2bc]"
                          />
                        </td>
                        <td className="px-3 py-3 font-mono text-xs font-semibold text-slate-500">
                          BK-{String(s.id).toString().slice(-4).padStart(4, "0")}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-medium text-slate-800">{s.customer_name}</p>
                          <p className="text-xs text-slate-400">{s.mobile_number}</p>
                        </td>
                        <td className="px-3 py-3 text-slate-600">
                          {s.booking_date}
                          <span className="ml-1 text-xs text-slate-400">{s.booking_time}</span>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-slate-800">
                          PKR {s.payable.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-emerald-600">
                          PKR {s.paid.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-rose-500">
                          PKR {s.to_be_paid.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <StatusChip label={s.payment_status} tone={payTone} />
                        </td>
                        <td className="px-3 py-3 text-center">
                          <StatusChip label={s.booking_status} tone={bkTone} />
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2 opacity-80 transition-opacity group-hover:opacity-100">
                            {canUpdate && (
                              <button
                                title="Payment"
                                onClick={() => openPaymentModal(s.id)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-[#1ec2bc] hover:bg-[#1ec2bc]/5 hover:text-[#149490]"
                              >
                                Pay
                              </button>
                            )}
                            {canUpdate && isPending && (
                              <button
                                title="Complete"
                                onClick={() => handleComplete(s.id)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-600"
                              >
                                Complete
                              </button>
                            )}
                            {canUpdate && isPending && (
                              <button
                                title="Reject"
                                onClick={() => handleReject(s.id)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                              >
                                Reject
                              </button>
                            )}
                            {canUpdate && isPending && (
                              <button
                                title="Edit"
                                onClick={() => handleEdit(s)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-[#1ec2bc] hover:bg-[#1ec2bc]/5 hover:text-[#149490]"
                              >
                                Edit
                              </button>
                            )}
                            {canDelete && isPending && (
                              <button
                                title="Delete"
                                onClick={() => handleDelete(s.id)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                              >
                                Delete
                              </button>
                            )}
                            {canPrint && (
                              <button
                                title="Print"
                                onClick={() => handlePrint(s.id)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800"
                              >
                                Print
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {bookingsRecord.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-16 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <span
                            className="flex h-12 w-12 items-center justify-center rounded-full"
                            style={{ backgroundColor: "#1ec2bc1a", color: PRIMARY }}
                          >
                            <MdEventAvailable className="text-2xl" />
                          </span>
                          <p className="text-sm text-slate-400">
                            No bookings yet. Use "New Booking" above to add one.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>

      {paymentModalBookingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="mb-3 text-sm font-bold text-slate-800">Record Payment</h3>

            {bookingInPaymentModal && (
              <div className="mb-3 grid grid-cols-2 gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs">
                <div>
                  <p className="text-slate-400">Paid so far</p>
                  <p className="font-bold text-emerald-600">
                    PKR {actualPaidFromPayments.toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400">Remaining</p>
                  <p className="font-bold text-rose-500">PKR {modalRemaining.toLocaleString()}</p>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <input
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="Amount"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
              />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cheque">Cheque</option>
                <option value="mobile_wallet">Mobile Wallet</option>
              </select>
              <input
                value={paymentRemarks}
                onChange={(e) => setPaymentRemarks(e.target.value)}
                placeholder="Remarks (optional)"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
              />
              <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-100 p-2">
                {bookingPayments.length === 0 && (
                  <p className="text-xs text-slate-400">No payments yet.</p>
                )}
                {bookingPayments.map((p) => (
                  <div key={p.id} className="flex justify-between text-xs text-slate-600">
                    <span>
                      {p.payment_date} — {p.payment_method}
                    </span>
                    <span className="font-semibold">PKR {Number(p.amount).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={closePaymentModal}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100"
              >
                Close
              </button>
              <button
                onClick={handleAddPayment}
                disabled={bookingInPaymentModal?.payment_status === "Paid"}
                className="rounded-lg bg-[#1ec2bc] px-4 py-2 text-sm font-bold text-white hover:bg-[#18a29d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}