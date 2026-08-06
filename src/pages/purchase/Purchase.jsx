import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify"; // adjust to match your existing toast import
import { MdAdd, MdClose, MdInventory, MdRefresh, MdShoppingBag } from "react-icons/md";
import { Pencil, Trash2, Filter, X as XIcon } from "lucide-react";

import usePermissions from "../../hooks/usePermissions"; // adjust path to match your project
import Field from "../../components/ui/Field";
import TextInput from "../../components/ui/TextInput";
import DatePicker from "../../components/ui/DatePicker";
import Button from "../../components/ui/Button";
import SearchableSelect from "../../components/ui/SearchableSelect";
import { TableShell, TableHeadRow, RowActions, TablePagination } from "../../components/ui/DataTable";

import {
  fetchPurchases,
  fetchPurchaseById,
  createPurchase,
  updatePurchase,
  deletePurchase,
  clearError,
  clearActivePurchase,
} from "../../features/purchase/purchaseSlice";

// Ready-made slices — adjust import paths/action names if yours differ
import { fetchSuppliers } from "../../features/supplier/supplierSlice";
import { fetchCategories } from "../../features/category/categorySlice";
import { fetchItems } from "../../features/items/itemsSlice";
import { fetchBusinessUnits } from "../../features/businessUnit/businessUnitSlice";

// Brand palette: primary teal, white secondary — matches ItemPage / Sales.
// Semantic colors (emerald/amber/rose) stay as-is since they carry meaning
// (paid/partial/unpaid), not brand color.
const PRIMARY = "#1ec2bc";
const PRIMARY_HOVER = "#18a29d";

function createEmptyRow() {
  return {
    id: Date.now() + Math.random(),
    category_id: "",
    item_id: "",
    purchase_price: "",
    sale_price: "",
    quantity: 1,
    total: 0,
  };
}

function getPaymentStatus(record) {
  const toBePaid = parseFloat(record.to_be_paid ?? record.payable - record.paid ?? 0);
  const paid = parseFloat(record.paid || 0);
  if (toBePaid <= 0) return { label: "Paid", tone: "emerald" };
  if (paid > 0) return { label: "Partial", tone: "amber" };
  return { label: "Unpaid", tone: "rose" };
}

function getReceiptStatus(record) {
  if (record.order_status === "received") return { label: "Received", tone: "teal" };
  return { label: "Pending", tone: "slate" };
}

// Generates the next sequential invoice number from the current list,
// e.g. last "PUR-2026020" -> "PUR-2026021". Adjust padding/prefix rule
// here if your backend format differs.
function generateNextInvoiceNo(purchasesRecord) {
  const year = new Date().getFullYear();
  const prefix = `PUR-${year}`;
  const numbers = purchasesRecord
    .map((p) => p.invoice_no)
    .filter((no) => typeof no === "string" && no.startsWith("PUR-"))
    .map((no) => parseInt(no.replace(/^PUR-\d{0,4}/, "").replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const nextSeq = (numbers.length ? Math.max(...numbers) : 0) + 1;
  return `${prefix}${String(nextSeq).padStart(3, "0")}`;
}

// Normalizes a record's date field into a Date object for range comparisons.
// Adjust the field name here if your API returns purchase_date instead of created_at.
// function getRecordDate(record) {
//   const raw = record.created_at || record.purchase_date;
//   if (!raw) return null;
//   const d = new Date(raw);
//   return Number.isNaN(d.getTime()) ? null : d;
// }

// Checks whether a record contains a given item — supports either a
// line-items array on the record (record.items[].item_id) or a single
// item_id on the record itself, depending on what your list endpoint returns.
function recordHasItem(record, itemId) {
  if (!itemId) return true;
  if (Array.isArray(record.items)) {
    return record.items.some((it) => String(it.item_id ?? it.id) === String(itemId));
  }
  if (record.item_id != null) {
    return String(record.item_id) === String(itemId);
  }
  return true;
}

// ── Design system pieces (teal-on-white brand theme, light + dark mode) ────

function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none p-5 ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h2>}
            {subtitle && <p className="text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>}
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
    <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 flex items-center gap-2 rounded-md border border-[#1ec2bc]/20 bg-[#1ec2bc]/5 px-2 py-1 dark:border-[#1ec2bc]/30 dark:bg-[#1ec2bc]/10">
        <span className="h-3 w-1 rounded-full" style={{ backgroundColor: PRIMARY }} />
        <h3 className="text-[12px] font-bold uppercase tracking-tight text-slate-800 dark:text-slate-200">{title}</h3>
      </div>
      {children}
    </div>
  );
}

const SelectInput = SearchableSelect;

function StatusChip({ label, tone }) {
  const styles = {
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400",
    teal: "bg-[#1ec2bc]/10 text-[#149490] dark:bg-[#1ec2bc]/15 dark:text-[#4dd4cf]",
    slate: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[tone] || styles.slate}`}>{label}</span>;
}

function ItemsCell({ itemNames }) {
  if (!itemNames) return <span className="text-xs text-slate-300 dark:text-slate-600">—</span>;
  const items = itemNames.split(", ").filter(Boolean);
  const shown = items.slice(0, 2);
  const extra = items.length - shown.length;
  return (
    <div className="flex flex-wrap gap-1 max-w-[220px]">
      {shown.map((name) => (
        <span
          key={name}
          className="rounded-md bg-[#1ec2bc]/8 px-2 py-0.5 text-[11px] font-medium text-[#149490] dark:bg-[#1ec2bc]/15 dark:text-[#4dd4cf]"
        >
          {name}
        </span>
      ))}
      {extra > 0 && (
        <span
          title={items.slice(2).join(", ")}
          className="cursor-default rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400"
        >
          +{extra} more
        </span>
      )}
    </div>
  );
}

function Pager({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 dark:border-slate-800">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        Previous
      </button>
      <div className="flex items-center gap-1">
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`h-7 w-7 rounded-md text-xs font-semibold transition ${
              p === page
                ? "bg-[#1ec2bc] text-white"
                : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            }`}
          >
            {p}
          </button>
        ))}
      </div>
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        Next
      </button>
    </div>
  );
}


export default function PurchasePage() {
  const dispatch = useDispatch();
  const { can, canAny } = usePermissions();

  const canRead = can("ACCESS.PURCHASES.READ");
  const canCreate = can("ACCESS.PURCHASES.CREATE");
  const canUpdate = can("ACCESS.PURCHASES.UPDATE");
  const canDelete = can("ACCESS.PURCHASES.DELETE");
  const canShowActionsColumn = canAny(["ACCESS.PURCHASES.UPDATE", "ACCESS.PURCHASES.DELETE"]);

  const {
    items: purchasesRecord,
    loading,
    meta,
    saving,
    error,
  } = useSelector((state) => state.purchases);
const activePurchase = useSelector((state) => state.purchases.activePurchase);
  // Ready-made slices — adjust selector paths if your state shape differs
  const { items: SUPPLIERS = [] } = useSelector((state) => state.suppliers);
  const { items: CATEGORIES = [] } = useSelector((state) => state.categories);
  const { items: ITEMS = [] } = useSelector((state) => state.items);
  const { items: BUSINESS_UNITS = [] } = useSelector((state) => state.businessUnits);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  const [supplierId, setSupplierId] = useState("");
  const [businessUnitId, setBusinessUnitId] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [purchaseItems, setPurchaseItems] = useState([createEmptyRow()]);
  const [discountAmount, setDiscountAmount] = useState("");
  const [givenAmount, setGivenAmount] = useState("");

  // ── Table filters: date range, supplier, item ──────────────────────────
  const [filterFromDate, setFilterFromDate] = useState("");
  const [filterToDate, setFilterToDate] = useState("");
  const [filterSupplierId, setFilterSupplierId] = useState("");
  const [filterItemId, setFilterItemId] = useState("");
  const [page, setPage] = useState(1);

  const hasActiveFilters = Boolean(filterFromDate || filterToDate || filterSupplierId || filterItemId);

  function clearFilters() {
    setFilterFromDate("");
    setFilterToDate("");
    setFilterSupplierId("");
    setFilterItemId("");
  }

  const filteredPurchasesRecord = useMemo(() => {
    return purchasesRecord.filter((record) => {
      if (filterSupplierId && String(record.supplier_id) !== String(filterSupplierId)) return false;
      if (filterItemId && !recordHasItem(record, filterItemId)) return false;

      if (filterFromDate || filterToDate) {
        const recordDate = getRecordDate(record);
        if (!recordDate) return false;
        if (filterFromDate && recordDate < new Date(filterFromDate)) return false;
        if (filterToDate) {
          const end = new Date(filterToDate);
          end.setHours(23, 59, 59, 999);
          if (recordDate > end) return false;
        }
      }
      return true;
    });
  }, [purchasesRecord, filterSupplierId, filterItemId, filterFromDate, filterToDate]);

  // Initial fetches, gated on read permission
useEffect(() => {
  if (canRead) {
    dispatch(fetchSuppliers());
    dispatch(fetchCategories());
    dispatch(fetchItems());
    dispatch(fetchBusinessUnits());
  }
}, [dispatch, canRead]);

useEffect(() => {
  setPage(1);
}, [filterSupplierId, filterItemId, filterFromDate, filterToDate]);

useEffect(() => {
  if (canRead) {
    dispatch(fetchPurchases({
      supplierId: filterSupplierId,
      itemId: filterItemId,
      fromDate: filterFromDate,
      toDate: filterToDate,
      page,
    }));
  }
}, [dispatch, canRead, filterSupplierId, filterItemId, filterFromDate, filterToDate, page]);

  // Toast on thunk error
  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const subTotal = useMemo(
    () => purchaseItems.reduce((sum, row) => sum + (Number(row.total) || 0), 0),
    [purchaseItems]
  );
  const payable = useMemo(() => Math.max(0, subTotal - (Number(discountAmount) || 0)), [subTotal, discountAmount]);
  const toBePaid = useMemo(() => Math.max(0, payable - (Number(givenAmount) || 0)), [payable, givenAmount]);

  const addRow = () => setPurchaseItems((prev) => [...prev, createEmptyRow()]);
  const removeRow = (id) => purchaseItems.length > 1 && setPurchaseItems((prev) => prev.filter((r) => r.id !== id));

  const updateRow = (id, field, value) => {
    setPurchaseItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const newRow = { ...row, [field]: value };
        if (field === "item_id" && value) {
          const found = ITEMS.find((i) => String(i.id) === String(value));
          if (found) {
            newRow.purchase_price = found.purchase_price;
            newRow.sale_price = found.sale_price;
          }
        }
        if (field === "category_id") {
          newRow.item_id = "";
          newRow.purchase_price = "";
          newRow.sale_price = "";
        }
        newRow.total = (Number(newRow.purchase_price) || 0) * (Number(newRow.quantity) || 0);
        return newRow;
      })
    );
  };

  function openNewForm() {
    setEditId(null);
    setSupplierId("");
    setBusinessUnitId("");
    setInvoiceNo(generateNextInvoiceNo(purchasesRecord));
    setPurchaseItems([createEmptyRow()]);
    setDiscountAmount("");
    setGivenAmount("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditId(null);
    dispatch(clearActivePurchase());
  }

  function handleEdit(rec) {
    setEditId(rec.id);
    setShowForm(true);
    // Fetches the full record (with line items) so the item rows can be
    // prefilled once your GET /purchases/:id endpoint returns them.
    dispatch(fetchPurchaseById(rec.id));
  }

 useEffect(() => {
  if (!activePurchase || !editId) return;

  // Header fields
  setSupplierId(String(activePurchase.supplier_id ?? ""));
  setBusinessUnitId(String(activePurchase.business_unit_id ?? ""));
  setInvoiceNo(activePurchase.invoice_no ?? "");
  setDiscountAmount(String(activePurchase.discount_amount ?? ""));
  setGivenAmount(String(activePurchase.paid ?? ""));

  // Line items: match item_id against ITEMS from itemSlice
  const mappedItems =
    Array.isArray(activePurchase.items) && activePurchase.items.length
      ? activePurchase.items.map((it) => {
          const itemId = String(it.item_id ?? "");
          const item = ITEMS.find((i) => String(i.id) === itemId);

          const categoryId = item ? String(item.item_category_id ?? "") : "";
          const purchasePrice = item
            ? String(item.purchase_price ?? "")
            : String(it.purchase_price ?? "");
          const salePrice = item
            ? String(item.sale_price ?? "")
            : String(it.sale_price ?? "");
          const quantity = Number(it.qty ?? 1);
          const total =
            Number(it.total ?? 0) ||
            Number(purchasePrice || 0) * quantity;

          return {
            id: it.id ?? Date.now() + Math.random(),
            category_id: categoryId,
            item_id: itemId,
            purchase_price: purchasePrice,
            sale_price: salePrice,
            quantity,
            total,
          };
        })
      : [createEmptyRow()];

  setPurchaseItems(mappedItems);
}, [activePurchase, editId, ITEMS]);

  function handleDelete(id) {
    dispatch(deletePurchase(id));
    if (editId === id) closeForm();
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!supplierId || !businessUnitId) return;

    const validItems = purchaseItems.filter((r) => r.item_id && Number(r.quantity) > 0);
    if (validItems.length === 0) return;

    const payload = {
      supplier_id: Number(supplierId),
      business_unit_id: Number(businessUnitId),
      invoice_no: invoiceNo,
      notes: "",
      discount_amount: Number(discountAmount) || 0,
      paid: Number(givenAmount) || 0,
      items: validItems.map((r) => ({
        item_id: Number(r.item_id),
        qty: Number(r.quantity),
        purchase_price: Number(r.purchase_price) || 0,
        sale_price: Number(r.sale_price) || 0,
      })),
    };

    

    if (editId) {
      dispatch(updatePurchase({ id: editId, payload }));
    } else {
      dispatch(createPurchase(payload));
    }

    closeForm();
  }

  if (!canRead) {
    return (
      <div className="min-h-screen w-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <main className="mx-auto w-full max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-400">
            You don't have permission to view this page.
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <main className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100 sm:text-2xl">Inventory Purchases</h1>
            <p className="text-sm text-slate-400 dark:text-slate-500">Log purchases and restock inventory via Goods Receipt.</p>
          </div>
          {!showForm && canCreate && (
            <button
              onClick={openNewForm}
              className="flex items-center gap-1.5 rounded-lg bg-[#1ec2bc] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#18a29d]"
            >
              <MdAdd className="text-base" /> New Purchase
            </button>
          )}
        </div>

        {showForm && (canCreate || (editId && canUpdate)) ? (
          <Card
            title={editId ? "Edit Purchase" : "New Purchase Order"}
            subtitle="Record supplier invoice and item details. Stock is updated after GRN confirmation."
            action={
              <button
                onClick={closeForm}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <MdClose className="text-sm" /> Close
              </button>
            }
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <SectionCard title="Vendor & Invoice Info">
                <div className="grid grid-cols-1 gap-4 py-1 sm:grid-cols-3">
                  <Field label="Supplier / Vendor" required>
                    <SelectInput
                      value={supplierId}
                      onChange={setSupplierId}
                      options={SUPPLIERS.map((s) => ({ value: s.id, label: s.supplier_name }))}
                      placeholder="Select supplier..."
                    />
                  </Field>
                  <Field label="Business Unit" required>
                    <SelectInput
                      value={businessUnitId}
                      onChange={setBusinessUnitId}
                      options={BUSINESS_UNITS.map((b) => ({ value: b.id, label: b.business_name }))}
                      placeholder="Select business unit..."
                    />
                  </Field>
                  <Field label="Supplier Invoice #">
                    <input
                      type="text"
                      value={invoiceNo}
                      onChange={(e) => setInvoiceNo(e.target.value)}
                      placeholder="Invoice number from supplier"
                      className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-[12px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    />
                  </Field>
                </div>
              </SectionCard>

              <SectionCard title="Items to Purchase">
                <div className="space-y-2">
                  <div className="hidden grid-cols-[1fr_1fr_90px_90px_80px_100px_40px] gap-2 px-1 sm:grid text-[9px] font-bold uppercase tracking-[0.18em] text-[#1ec2bc]/80 dark:text-[#4dd4cf]/80">
                    <div>Category</div>
                    <div>Product</div>
                    <div>Cost</div>
                    <div>Sale P.</div>
                    <div className="text-center">Qty</div>
                    <div className="text-right">Total</div>
                    <div />
                  </div>
                  {purchaseItems.map((row) => {
                    const availableItems = ITEMS.filter((i) => String(i.item_category_id) === String(row.category_id));
                    return (
                      <div
                        key={row.id}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-800/40 sm:grid-cols-[1fr_1fr_90px_90px_80px_100px_40px] sm:border-0 sm:bg-transparent sm:p-0"
                      >
                        <SelectInput
                          value={row.category_id}
                          onChange={(v) => updateRow(row.id, "category_id", v)}
                          options={CATEGORIES.map((c) => ({ value: c.id, label: c.category_name }))}
                          placeholder="Category"
                        />
                        <SelectInput
                          value={row.item_id}
                          onChange={(v) => updateRow(row.id, "item_id", v)}
                          disabled={!row.category_id}
                          options={availableItems.map((i) => ({ value: i.id, label: i.item_name }))}
                          placeholder="Select item"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={row.purchase_price}
                          onChange={(e) => updateRow(row.id, "purchase_price", e.target.value)}
                          placeholder="Cost"
                          className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right text-[11px] text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={row.sale_price}
                          onChange={(e) => updateRow(row.id, "sale_price", e.target.value)}
                          placeholder="Sale"
                          className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-right text-[11px] text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        />
                        <input
                          type="number"
                          min="1"
                          value={row.quantity}
                          onChange={(e) => updateRow(row.id, "quantity", e.target.value)}
                          className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-center text-[11px] font-bold text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        />
                        <div className="flex h-9 items-center justify-end rounded-md bg-white px-2 text-[11px] font-black text-slate-800 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700/60">
                          PKR {(Number(row.total) || 0).toLocaleString()}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeRow(row.id)}
                          className="flex h-9 w-9 items-center justify-center justify-self-end rounded-lg text-rose-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/20"
                        >
                          <MdClose className="text-base" />
                        </button>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={addRow}
                    className="group inline-flex items-center gap-2 rounded-xl border border-[#1ec2bc]/30 bg-[#1ec2bc]/10 px-4 py-2 text-[12px] font-bold text-[#149490] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#1ec2bc]/20 dark:border-[#1ec2bc]/30 dark:bg-[#1ec2bc]/10 dark:text-[#4dd4cf] dark:hover:bg-[#1ec2bc]/20"
                  >
                    <MdAdd className="h-4 w-4 transition duration-300 group-hover:rotate-90" /> Add Line
                  </button>
                </div>
              </SectionCard>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <SectionCard title="Payment Summary">
                  <div className="space-y-3 py-1 text-sm">
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                      <span>Sub-Total</span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                        PKR {subTotal.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                      <span className="flex-1 text-slate-500 dark:text-slate-400">Discount</span>
                      <input
  type="number"
  step="0.01"
  value={discountAmount}
  onChange={(e) => setDiscountAmount(e.target.value)}
  onWheel={(e) => e.target.blur()}
  placeholder="0.00"
                        className="h-9 w-full rounded border border-slate-300 px-2 text-right text-[12px] text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-32"
                      />
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2 dark:border-slate-800">
                      <span className="font-bold text-slate-700 dark:text-slate-300">NET PAYABLE</span>
                      <span className="font-mono text-xl font-black" style={{ color: PRIMARY }}>
                        PKR {payable.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </SectionCard>

                <SectionCard title="Cash Settlement">
                  <div className="space-y-4 py-1">
                    <div className="space-y-1">
                      <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                        Amount Paid Now
                      </p>
                      <input
                        type="number"
                        value={givenAmount}
                        onChange={(e) => setGivenAmount(e.target.value)}
                        placeholder="0.00"
                        className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-black text-emerald-700 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-slate-800 dark:bg-slate-800 dark:text-emerald-400 dark:focus:bg-slate-700"
                      />
                    </div>
                    {payable > 0 && (
                      <div
                        className={`flex items-center justify-between rounded-xl border-2 p-3 ${
                          toBePaid <= 0
                            ? "border-emerald-100 bg-emerald-50 dark:border-emerald-900/30 dark:bg-emerald-900/20"
                            : Number(givenAmount) > 0
                            ? "border-amber-100 bg-amber-50 dark:border-amber-900/30 dark:bg-amber-900/20"
                            : "border-rose-100 bg-rose-50 dark:border-rose-900/30 dark:bg-rose-900/20"
                        }`}
                      >
                        <span
                          className={`text-[11px] font-black uppercase tracking-widest ${
                            toBePaid <= 0
                              ? "text-emerald-700 dark:text-emerald-400"
                              : Number(givenAmount) > 0
                              ? "text-amber-700 dark:text-amber-400"
                              : "text-rose-700 dark:text-rose-400"
                          }`}
                        >
                          {toBePaid <= 0 ? "Fully paid" : Number(givenAmount) > 0 ? "Partial — due" : "Unpaid"}
                        </span>
                        <span
                          className={`font-mono text-lg font-black ${
                            toBePaid <= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : Number(givenAmount) > 0
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          PKR {toBePaid.toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                </SectionCard>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl px-6 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  {editId ? "Cancel edit" : "Discard"}
                </button>
                <button
                  type="submit"
                  disabled={payable <= 0 || saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1ec2bc] px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#1ec2bc]/20 transition hover:bg-[#18a29d] disabled:opacity-50 sm:px-10"
                >
                  <MdShoppingBag className="h-5 w-5" />
                  {editId ? "Update Purchase" : "Save Purchase"}
                </button>
              </div>
            </form>
          </Card>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
            {/* Table header bar — matches ItemPage / Sales history layout */}
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: PRIMARY }}
                >
                  <MdInventory className="text-base" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Purchase Records</h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
  {purchasesRecord.length} of {meta?.total ?? purchasesRecord.length}{" "}
  {purchasesRecord.length === 1 ? "order" : "orders"} shown
</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
  onClick={() => dispatch(fetchPurchases({ supplierId: filterSupplierId, itemId: filterItemId, fromDate: filterFromDate, toDate: filterToDate, page }))}
  disabled={loading}
  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
>
  <MdRefresh className={`text-sm ${loading ? "animate-spin" : ""}`} /> Refresh
</button>

              </div>
            </div>

            {/* Filters — date range, supplier, item */}
            <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/20">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                <Filter className="h-3.5 w-3.5" style={{ color: PRIMARY }} />
                Filters
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Field label="From Date">
                  <input
                    type="date"
                    value={filterFromDate}
                    onChange={(e) => setFilterFromDate(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-[11px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 [color-scheme:light] dark:[color-scheme:dark]"
                  />
                </Field>
                <Field label="To Date">
                  <input
                    type="date"
                    value={filterToDate}
                    onChange={(e) => setFilterToDate(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-[11px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 [color-scheme:light] dark:[color-scheme:dark]"
                  />
                </Field>
                <Field label="Supplier">
                  <SelectInput
                    value={filterSupplierId}
                    onChange={setFilterSupplierId}
                    options={SUPPLIERS.map((s) => ({ value: s.id, label: s.supplier_name }))}
                    placeholder="All suppliers"
                  />
                </Field>
                <Field label="Item">
                  <SelectInput
                    value={filterItemId}
                    onChange={setFilterItemId}
                    options={ITEMS.map((i) => ({ value: i.id, label: i.item_name }))}
                    placeholder="All items"
                  />
                </Field>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={clearFilters}
                    disabled={!hasActiveFilters}
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <XIcon className="h-3.5 w-3.5" /> Clear Filters
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex flex-col items-center gap-2 py-16">
                  <span
                    className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 dark:border-slate-700"
                    style={{ borderTopColor: PRIMARY }}
                  />
                  <p className="text-sm text-slate-400 dark:text-slate-500">Loading purchase records...</p>
                </div>
              ) : (
                <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500">
  <th className="w-10 px-5 py-3 font-semibold">#</th>
  <th className="px-3 py-3 font-semibold">Invoice</th>
  <th className="px-3 py-3 font-semibold">Supplier</th>
  <th className="px-3 py-3 font-semibold">Items</th>
  <th className="px-3 py-3 font-semibold">Date</th>
  <th className="px-3 py-3 text-right font-semibold">Payable</th>
  <th className="px-3 py-3 text-right font-semibold">Paid</th>
  <th className="px-3 py-3 text-right font-semibold">Due</th>
  <th className="px-3 py-3 text-center font-semibold">Payment</th>
  <th className="px-3 py-3 text-center font-semibold">Receipt</th>
  {canShowActionsColumn && <th className="px-5 py-3 text-right font-semibold">Actions</th>}
</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredPurchasesRecord.map((s, index) => {
                      const payStatus = getPaymentStatus(s);
                      const receiptStatus = getReceiptStatus(s);
                      const toBePaidAmt = parseFloat(s.to_be_paid ?? s.payable - s.paid ?? 0);
                      return (
                        <tr
                          key={s.id}
                          className="group text-slate-600 transition-colors hover:bg-slate-50/80 dark:text-slate-300 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-5 py-3 font-mono text-xs text-slate-400 dark:text-slate-500">
                            {String(index + 1).padStart(2, "0")}
                          </td>
                          <td className="px-3 py-3">
  <p className="font-mono text-xs font-semibold" style={{ color: PRIMARY }}>
    {s.invoice_no}
  </p>
</td><td className="px-3 py-3">
  <p className="font-medium text-slate-800 dark:text-slate-100">{s.supplier_name || "—"}</p>
</td>
<td className="px-3 py-3">
  <ItemsCell itemNames={s.item_names} />
</td>
<td className="px-3 py-3 text-xs text-slate-400 dark:text-slate-500">
  {new Date(s.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
</td>
                          <td className="px-3 py-3 text-right font-semibold text-slate-800 dark:text-slate-100">
                            PKR {Number(s.payable || 0).toLocaleString()}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                            PKR {Number(s.paid || 0).toLocaleString()}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold">
                            <span className={toBePaidAmt > 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-400 dark:text-slate-500"}>
                              PKR {toBePaidAmt.toLocaleString()}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusChip label={payStatus.label} tone={payStatus.tone} />
                          </td>
                          <td className="px-3 py-3 text-center">
                            <StatusChip label={receiptStatus.label} tone={receiptStatus.tone} />
                          </td>
                          {canShowActionsColumn && (
                            <td className="px-5 py-3 text-right">
                              <div className="flex justify-end gap-2 opacity-80 transition-opacity group-hover:opacity-100">
                                {canUpdate && (
                                  <button
                                    onClick={() => {
      handleEdit(s);
    }}
                                    title="Edit purchase"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-[#1ec2bc] hover:bg-[#1ec2bc]/5 hover:text-[#149490] dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#4dd4cf]"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    onClick={() => handleDelete(s.id)}
                                    title="Delete purchase"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                    {filteredPurchasesRecord.length === 0 && (
                      <tr>
                        <td colSpan={canShowActionsColumn ? 10 : 9} className="py-16 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <span
                              className="flex h-12 w-12 items-center justify-center rounded-full"
                              style={{ backgroundColor: "#1ec2bc1a", color: PRIMARY }}
                            >
                              <MdShoppingBag className="text-2xl" />
                            </span>
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                              {purchasesRecord.length === 0
                                ? 'No purchase records yet. Use "New Purchase" above to add one.'
                                : "No purchase records match the selected filters."}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
            <Pager page={meta?.page ?? page} totalPages={meta?.totalPages ?? 1} onPageChange={setPage} />
          </div>
        )}
      </main>
    </div>
  );
}