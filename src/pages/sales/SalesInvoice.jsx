import { useEffect, useState, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { motion, AnimatePresence } from "framer-motion";
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  ActionButton,
  StatusChip,
} from "../../components/layout/PageShell.jsx";
import {
  MdAdd,
  MdReceipt,
  MdSearch,
  MdLock,
  MdRefresh,
  MdClose,
  MdEventNote,
  MdInventory2,
  MdPrint,
} from "react-icons/md";
import usePermissions from "../../hooks/usePermissions"; // adjust path if different
import SearchableSelect from "../../components/ui/SearchableSelect";
import { confirmAction } from "../../components/ui/ConfimDialog";
import {
  fetchSales,
  fetchSaleById,
  fetchNextReceiptNo,
  createSale,
  updateSale,
  fetchSalesSummary,
  deleteSale,
  clearSalesError,
  clearSelectedSale,
} from "../../features/sale/saleSlice";
import { fetchCustomers } from "../../features/customer/customerSlice";
import { fetchCategories } from "../../features/category/categorySlice";
import { fetchItems } from "../../features/items/itemsSlice.js";
import {
  fetchBookings,
  fetchBookingById,
  clearSelectedBooking,
} from "../../features/booking/bookingSlice";

const PERMISSIONS = {
  READ: "ACCESS.SALES.READ",
  CREATE: "ACCESS.SALES.CREATE",
  UPDATE: "ACCESS.SALES.UPDATE",
  DELETE: "ACCESS.SALES.DELETE",
};

// Brand palette: primary teal, white secondary. Semantic colors
// (emerald/rose/amber/violet) stay as-is since they carry meaning
// (paid/due/pending/booking-sourced), not brand color.
const PRIMARY = "#1ec2bc";
const PRIMARY_HOVER = "#18a29d";

const SECTION_ACCENT = "bg-[#1ec2bc]";
const SECTION_HEADER_BG =
  "border-[#1ec2bc]/20 bg-[#1ec2bc]/5 dark:border-[#1ec2bc]/30 dark:bg-[#1ec2bc]/10";

// Options for the Payment Status filter (native <select> replaced with
// SearchableSelect below, for consistency with the Customer/Category/Item filters).
const PAYMENT_STATUS_OPTIONS = [
  { value: "paid", label: "Paid" },
  { value: "partially_paid", label: "Partial" },
  { value: "unpaid", label: "Unpaid" },
  { value: "credit", label: "Credit (Unpaid + Partial)" },
];

function SectionCard({ title, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div
        className={`mb-1.5 flex items-center gap-2 rounded-md border px-2 py-1 ${SECTION_HEADER_BG}`}
      >
        <span className={`h-3 w-1 rounded-full ${SECTION_ACCENT}`} />
        <h3 className="text-[12px] font-bold text-slate-800 uppercase tracking-tight dark:text-slate-200">
          {title}
        </h3>
      </div>
      {children}
    </div>
  );
}

function createEmptyRow() {
  return {
    id: Date.now() + Math.random(),
    categoryId: "",
    categoryName: "",
    itemId: "",
    price: "",
    quantity: 1,
    total: 0,
  };
}

// ── Hidden hardware barcode scanner support (unchanged from original) ──────
const SCAN_MAX_GAP_MS = 50;
const SCAN_MIN_LENGTH = 4;
const SCAN_IDLE_RESET_MS = 300;

function isEditableElement(el) {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

function useGlobalBarcodeScanner({ enabled, onScan }) {
  const bufferRef = useRef("");
  const lastKeyTimeRef = useRef(0);
  const idleTimerRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;

    function resetBuffer() {
      bufferRef.current = "";
      lastKeyTimeRef.current = 0;
    }

    function handleKeyDown(e) {
      const activeEl = document.activeElement;
      if (isEditableElement(activeEl)) {
        resetBuffer();
        return;
      }

      const now = Date.now();
      const gap = lastKeyTimeRef.current ? now - lastKeyTimeRef.current : 0;

      if (e.key === "Enter" || e.key === "Tab") {
        const buffer = bufferRef.current;
        resetBuffer();
        if (buffer.length >= SCAN_MIN_LENGTH) {
          e.preventDefault();
          onScan(buffer);
        }
        return;
      }

      if (e.key.length !== 1) return;

      if (bufferRef.current && gap > SCAN_MAX_GAP_MS) {
        bufferRef.current = "";
      }

      bufferRef.current += e.key;
      lastKeyTimeRef.current = now;

      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(resetBuffer, SCAN_IDLE_RESET_MS);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    };
  }, [enabled, onScan]);
}

// Booking-sourced invoices get a distinguishing receipt prefix so they're
// visually/traceably different from manually created ones in the log below.
const BOOKING_RECEIPT_PREFIX = "BKG-";

// Builds a minimal, self-contained HTML receipt for the print window.
// Accepts a "full" sale record (i.e. the payload returned by fetchSaleById,
// which includes line items) — falls back gracefully if items are absent.
function buildReceiptHtml(sale) {
  const rows = (sale.items || [])
    .map((it) => {
      const name = it.item_name || it.itemName || `Item #${it.item_id}`;
      const qty = it.qty || it.quantity || 0;
      const price = Number(it.unit_price ?? it.price ?? 0);
      const total = Number(it.total_price ?? it.total ?? price * qty);
      return `
        <tr>
          <td style="padding:4px 0;">${name}</td>
          <td style="padding:4px 0;text-align:center;">${qty}</td>
          <td style="padding:4px 0;text-align:right;">${price.toLocaleString()}</td>
          <td style="padding:4px 0;text-align:right;">${total.toLocaleString()}</td>
        </tr>`;
    })
    .join("");

  const dateStr = sale.created_at
    ? new Date(sale.created_at).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

  return `
    <html>
      <head>
        <title>Invoice ${sale.receipt_no || ""}</title>
        <style>
          * { box-sizing: border-box; font-family: 'Courier New', monospace; }
          body { width: 300px; margin: 0 auto; padding: 16px; color: #111; }
          h1 { font-size: 16px; margin: 0 0 2px; text-align: center; }
          .muted { color: #555; font-size: 11px; text-align: center; margin-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          thead td { border-bottom: 1px dashed #333; font-weight: bold; padding-bottom: 4px; }
          tfoot td { border-top: 1px dashed #333; padding-top: 4px; font-weight: bold; }
          .row { display: flex; justify-content: space-between; font-size: 12px; margin: 2px 0; }
          hr { border: none; border-top: 1px dashed #333; margin: 8px 0; }
        </style>
      </head>
      <body>
        <h1>Invoice ${sale.receipt_no || ""}</h1>
        <p class="muted">${dateStr}</p>
        <div class="row"><span>Customer</span><span>${sale.customer_name || "Walk-in"}</span></div>
        <div class="row"><span>Mobile</span><span>${sale.mobile || "—"}</span></div>
        <hr />
        <table>
          <thead>
            <tr>
              <td>Item</td>
              <td style="text-align:center;">Qty</td>
              <td style="text-align:right;">Price</td>
              <td style="text-align:right;">Total</td>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <hr />
        <div class="row"><span>Gross Total</span><span>PKR ${Number(sale.sub_total || 0).toLocaleString()}</span></div>
        <div class="row"><span>Discount</span><span>PKR ${Number(sale.discount || 0).toLocaleString()}</span></div>
        <div class="row"><span>Payable</span><span>PKR ${Number(sale.payable || 0).toLocaleString()}</span></div>
        <div class="row"><span>Received</span><span>PKR ${Number(sale.paid || 0).toLocaleString()}</span></div>
        <hr />
        <p class="muted">Thank you for your business!</p>
      </body>
    </html>`;
}

export default function Sales() {
  const dispatch = useDispatch();
  const { can } = usePermissions();

  const canReadSale = can(PERMISSIONS.READ);
  const canCreateSale = can(PERMISSIONS.CREATE);
  const canUpdateSale = can(PERMISSIONS.UPDATE);
  const canDeleteSale = can(PERMISSIONS.DELETE);

  const {
    items: salesRecord,
    loading,
    saving,
    error,
    meta,
    summary,
    summaryLoading,
    nextReceiptNo,
    selectedSale,
    selectedLoading,
  } = useSelector((state) => state.sales);
  const { items: customers } = useSelector((state) => state.customers);
  const { items: categories } = useSelector((state) => state.categories);
  const { items } = useSelector((state) => state.items);
  const {
    items: allBookings,
    loading: bookingsLoading,
    selectedBooking,
    selectedLoading: bookingDetailLoading,
  } = useSelector((state) => state.bookings);
  const { user: currentUser } = useSelector((state) => state.auth);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [scanningBarcode, setScanningBarcode] = useState(false);
  const [printingId, setPrintingId] = useState(null);

  const [invoiceSource, setInvoiceSource] = useState("manual"); // "manual" | "booking"
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const [mobileNumber, setMobileNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerId, setCustomerId] = useState(null);
  const [invoiceItems, setInvoiceItems] = useState([createEmptyRow()]);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [debouncedCustomerName, setDebouncedCustomerName] = useState("");
  const [discount, setDiscount] = useState("");
  const [givenAmount, setGivenAmount] = useState("");
  const [description, setDescription] = useState("");

  const [filterFromDate, setFilterFromDate] = useState("");
  const [filterToDate, setFilterToDate] = useState("");
  const [filterCustomerId, setFilterCustomerId] = useState("");
  const [filterItemId, setFilterItemId] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [filterStatus, setFilterStatus] = useState(""); // '' | 'paid' | 'partially_paid' | 'unpaid' | 'credit'
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  const hasActiveFilters = Boolean(
    filterFromDate ||
    filterToDate ||
    filterCustomerId ||
    filterItemId ||
    filterCategoryId ||
    filterStatus ||
    searchQuery,
  );

  function clearFilters() {
    setFilterFromDate("");
    setFilterToDate("");
    setFilterCustomerId("");
    setFilterItemId("");
    setFilterCategoryId("");
    setFilterStatus("");
    setSearchQuery("");
  }

  const currentFilters = useMemo(
    () => ({
      fromDate: filterFromDate,
      toDate: filterToDate,
      customerId: filterCustomerId,
      itemId: filterItemId,
      categoryId: filterCategoryId,
      status: filterStatus,
      search: debouncedSearchQuery, // ← changed
      page,
    }),
    [
      filterFromDate,
      filterToDate,
      filterCustomerId,
      filterItemId,
      filterCategoryId,
      filterStatus,
      debouncedSearchQuery,
      page,
    ],
  );

  useEffect(() => {
    if (canReadSale) {
      dispatch(fetchCustomers());
      dispatch(fetchCategories());
      dispatch(fetchItems());
      dispatch(fetchNextReceiptNo());
      dispatch(fetchBookings());
    }
  }, [dispatch, canReadSale]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (canReadSale) {
      dispatch(fetchSales(currentFilters));
      dispatch(fetchSalesSummary(currentFilters));
    }
  }, [dispatch, canReadSale, currentFilters]);

  useEffect(() => {
    setPage(1);
  }, [
    filterFromDate,
    filterToDate,
    filterCustomerId,
    filterItemId,
    filterCategoryId,
    filterStatus,
    searchQuery,
  ]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearSalesError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedCustomerName(customerName), 300);
    return () => clearTimeout(timer);
  }, [customerName]);

  // Bookings belonging to the currently locked-in customer, newest first.
  const customerBookings = useMemo(() => {
    if (!customerId) return [];
    return allBookings.filter(
      (b) => String(b.customer_id) === String(customerId),
    );
  }, [allBookings, customerId]);

  useEffect(() => {
    if (invoiceSource === "manual") {
      setSelectedBookingId(null);
      dispatch(clearSelectedBooking());
    }
  }, [invoiceSource, dispatch]);

  useEffect(() => {
    if (invoiceSource === "booking" && selectedBookingId) {
      dispatch(fetchBookingById(selectedBookingId));
    }
  }, [invoiceSource, selectedBookingId, dispatch]);

  // Populate the cart from the selected booking's line items. Booking API
  // only returns item_id/qty/unit_price/total_price/item_name per line — no
  // category info — so we resolve item_category_id from itemsSlice by
  // item_id, then resolve the category's display name from categorySlice.
 useEffect(() => {
  if (invoiceSource !== "booking" || !selectedBooking) return;
  if (String(selectedBooking.id) !== String(selectedBookingId)) return;
  if (items.length === 0) return;

  if (selectedBooking.items && selectedBooking.items.length > 0) {
    setInvoiceItems(
      selectedBooking.items.map((bookingItem) => {
        const catalogItem = items.find(
          (i) => String(i.id) === String(bookingItem.item_id),
        );
        const categoryId = catalogItem?.item_category_id || "";
        const category = categories.find(
          (c) => String(c.id) === String(categoryId),
        );
        const categoryName =
          category?.category_name || catalogItem?.category_name || "";

        return {
          id: Date.now() + Math.random(),
          categoryId,
          categoryName,
          itemId: bookingItem.item_id || "",
          price: bookingItem.unit_price ?? bookingItem.price ?? 0,
          quantity: bookingItem.qty || bookingItem.quantity || 1,
          total:
            bookingItem.total_price ||
            Number(bookingItem.unit_price ?? 0) *
              Number(bookingItem.qty || 1),
        };
      }),
    );
  }
  if (selectedBooking.description) setDescription(selectedBooking.description);

  // Carry over discount and amount already paid on the booking
  if (selectedBooking.discount != null) setDiscount(selectedBooking.discount);
  const alreadyPaid = selectedBooking.actual_paid ?? selectedBooking.paid ?? 0;
  setGivenAmount(alreadyPaid);
}, [selectedBooking, selectedBookingId, invoiceSource, items, categories]);

  function findItemByBarcode(code) {
    const normalized = String(code).trim();
    return (
      items.find((i) => {
        const candidates = [i.label_barcode, i.barCode, i.barcode];
        return candidates.some(
          (c) => c != null && String(c).trim() === normalized,
        );
      }) || null
    );
  }

  function handleBarcodeScan(code) {
    if (scanningBarcode) return;
    setScanningBarcode(true);
    try {
      const found = findItemByBarcode(code);
      if (!found) {
        toast.error(`No item found for scanned barcode "${code}".`);
        return;
      }

      const itemId = String(found.id);
      const categoryId =
        found.item_category_id || found.category_id || found.categoryId || "";
      const category = categories.find(
        (c) => String(c.id) === String(categoryId),
      );
      const categoryName = category?.category_name || found.category_name || "";
      const price = Number(found.sale_price ?? found.salePrice ?? 0);
      const itemName = found.item_name || found.itemName || "Item";

      setInvoiceItems((prev) => {
        const existingIndex = prev.findIndex(
          (r) => String(r.itemId) === itemId,
        );
        if (existingIndex !== -1) {
          const updated = [...prev];
          const row = updated[existingIndex];
          const newQty = (Number(row.quantity) || 0) + 1;
          updated[existingIndex] = {
            ...row,
            quantity: newQty,
            total: (Number(row.price) || 0) * newQty,
          };
          return updated;
        }

        const newRow = {
          id: Date.now() + Math.random(),
          categoryId,
          categoryName,
          itemId,
          price,
          quantity: 1,
          total: price,
        };
        const emptyIndex = prev.findIndex((r) => !r.itemId);
        if (emptyIndex !== -1) {
          const updated = [...prev];
          updated[emptyIndex] = newRow;
          return updated;
        }
        return [...prev, newRow];
      });

      toast.success(`Scanned: ${itemName} added to cart.`);
    } finally {
      setScanningBarcode(false);
    }
  }

  useGlobalBarcodeScanner({
    enabled: canCreateSale && invoiceSource === "manual" && showForm,
    onScan: handleBarcodeScan,
  });

  const matchingCustomers = useMemo(() => {
    const q = debouncedCustomerName.trim().toLowerCase();
    if (q.length < 3) return [];
    return customers.filter(
      (c) =>
        c.mobile_number?.toLowerCase().includes(q) ||
        c.customer_name?.toLowerCase().includes(q),
    );
  }, [debouncedCustomerName, customers]);

  const handleCustomerNameChange = (e) => {
    const val = e.target.value;
    setCustomerName(val);
    setShowCustomerDropdown(val.trim().length >= 3);
    if (val.trim().length < 3) setCustomerId(null);
  };

  const handleMobileChange = (e) => {
    const val = e.target.value;
    setMobileNumber(val);
    if (val.length < 4) setCustomerId(null);
  };

  const handleSelectCustomer = (c) => {
    setMobileNumber(c.mobile_number);
    setCustomerName(c.customer_name);
    setCustomerId(c.id);
    setShowCustomerDropdown(false);
    setSelectedBookingId(null);
  };

  const subTotal = useMemo(
    () => invoiceItems.reduce((sum, r) => sum + (Number(r.total) || 0), 0),
    [invoiceItems],
  );
  const payable = useMemo(
    () => Math.max(0, subTotal - (Number(discount) || 0)),
    [subTotal, discount],
  );
  const remaining = useMemo(
    () => Math.max(0, payable - (Number(givenAmount) || 0)),
    [payable, givenAmount],
  );

  const addRow = () => setInvoiceItems((prev) => [...prev, createEmptyRow()]);
  const removeRow = (id) => {
    if (invoiceItems.length > 1)
      setInvoiceItems((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRow = (id, field, value) => {
    setInvoiceItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const newRow = { ...row, [field]: value };
        if (field === "itemId" && value) {
          const found = items.find((i) => String(i.id) === String(value));
          if (found) newRow.price = found.sale_price || 0;
        }
        if (field === "categoryId") {
          newRow.itemId = "";
          newRow.price = "";
          const category = categories.find(
            (c) => String(c.id) === String(value),
          );
          newRow.categoryName = category?.category_name || "";
        }
        newRow.total =
          (Number(newRow.price) || 0) * (Number(newRow.quantity) || 0);
        return newRow;
      }),
    );
  };

  const resetForm = () => {
    setEditId(null);
    dispatch(clearSelectedSale());
    dispatch(clearSelectedBooking());
    setInvoiceSource("manual");
    setSelectedBookingId(null);
    setMobileNumber("");
    setCustomerName("");
    setCustomerId(null);
    setInvoiceItems([createEmptyRow()]);
    setDiscount("");
    setGivenAmount("");
    setDescription("");
    dispatch(fetchNextReceiptNo());
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    resetForm();
    setShowForm(false);
  };

  const handleEdit = async (rec) => {
    if (!canUpdateSale) {
      toast.error("You don't have permission to edit sales invoices.");
      return;
    }

    setShowForm(true);
    setEditId(rec.id);
    const result = await dispatch(fetchSaleById(rec.id));
    if (!fetchSaleById.fulfilled.match(result)) return;

    const full = result.payload;
    setInvoiceSource(full.source === "booking" ? "booking" : "manual");
    setSelectedBookingId(full.booking_id || null);
    setMobileNumber(full.mobile || "");
    setCustomerName(full.customer_name || "");
    setCustomerId(full.customer_id || null);
    setDescription(full.description || "");
    setDiscount(full.discount || "");
    setGivenAmount(full.paid || "");

    if (full.items && full.items.length > 0) {
  setInvoiceItems(
    full.items.map((item) => {
      // Sale line items only carry item_id — resolve category via the
      // item catalog, same approach used for booking-sourced invoices.
      const catalogItem = items.find(
        (i) => String(i.id) === String(item.item_id),
      );
      const categoryId =
        item.item_category_id ||
        item.category_id ||
        catalogItem?.item_category_id ||
        "";
      const category = categories.find(
        (c) => String(c.id) === String(categoryId),
      );
      const categoryName =
        category?.category_name || catalogItem?.category_name || "";

      return {
        id: Date.now() + Math.random(),
        categoryId,
        categoryName,
        itemId: item.item_id || "",
        price: item.unit_price ?? item.price ?? 0,
        quantity: item.qty || item.quantity || 1,
        total: item.total_price || item.total || 0,
      };
    }),
  );
} else {
  setInvoiceItems([createEmptyRow()]);
}
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!canDeleteSale) {
      toast.error("You don't have permission to delete sales invoices.");
      return;
    }
    const confirmed = await confirmAction({
      title: "Delete sale",
      message:
        "This sales record will be removed. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    const result = await dispatch(deleteSale(id));
    if (deleteSale.fulfilled.match(result)) {
      toast.success("Sale record deleted successfully");
      if (editId === id) closeForm();
    }
  };

  // Fetches the full invoice (with line items) and opens a print dialog for
  // a single-receipt printout. Falls back to the row's summary data if the
  // detail fetch fails, so printing still works with whatever we have.
  const handlePrint = async (rec) => {
    if (printingId) return;
    setPrintingId(rec.id);
    try {
      let fullSale = rec;
      const result = await dispatch(fetchSaleById(rec.id));
      if (fetchSaleById.fulfilled.match(result)) {
        fullSale = result.payload;
      }

      const printWindow = window.open("", "_blank", "width=380,height=640");
      if (!printWindow) {
        toast.error("Please allow pop-ups to print invoices.");
        return;
      }
      printWindow.document.write(buildReceiptHtml(fullSale));
      printWindow.document.close();
      printWindow.focus();
      printWindow.onload = () => {
        printWindow.print();
      };
    } catch (err) {
      toast.error("Could not prepare the invoice for printing.");
    } finally {
      setPrintingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("1. handleSubmit fired");

    if (!canCreateSale && !canUpdateSale) {
      console.log("2. blocked - no permission");
      toast.error("You don't have permission to save sales invoices.");
      return;
    }

    if (invoiceSource === "booking" && !selectedBookingId) {
      console.log("3. blocked - no booking selected");
      toast.error("Please select a booking to bill against.");
      return;
    }

    const validItems = invoiceItems.filter(
      (r) => r.itemId && Number(r.quantity) > 0,
    );
    console.log("4. validItems:", validItems);
    if (validItems.length === 0) {
      console.log("5. blocked - no valid items");
      toast.error("Please add at least one valid item.");
      return;
    }

    const businessUnitId =
      invoiceSource === "booking"
        ? selectedBooking?.business_unit_id
        : currentUser?.business_unit_id || currentUser?.groupId;

    console.log(
      "6. businessUnitId:",
      businessUnitId,
      "currentUser:",
      currentUser,
    );
    if (!businessUnitId) {
      console.log("7. blocked - no business unit");
      toast.error("Could not determine business unit for this invoice.");
      return;
    }

    const itemsPayload = validItems.map((r) => ({
      item_id: parseInt(r.itemId, 10),
      qty: parseInt(r.quantity, 10),
      unit_price: parseFloat(r.price),
    }));

    const basePayload = {
      business_unit_id: businessUnitId,
      customer_id: customerId || null,
      description: description || null,
      discount: Number(discount) || 0,
      given_amount: Number(givenAmount) || 0,
      items: itemsPayload,
    };

    console.log("8. about to dispatch createSale");

    if (editId) {
      const result = await dispatch(updateSale({ id: editId, ...basePayload }));
      console.log("9. update result:", result);
      if (updateSale.fulfilled.match(result)) {
        toast.success("Invoice updated successfully!");
        closeForm();
        dispatch(fetchSales());
      }
    } else {
      const result = await dispatch(createSale(basePayload));
      console.log("9. create result:", result);
      if (createSale.fulfilled.match(result)) {
        toast.success("Invoice saved successfully!");
        closeForm();
        dispatch(fetchSales());
      }
    }
  };

  if (!canReadSale) {
    return (
      <PageShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center max-w-md mx-auto p-8 bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-rose-100 dark:border-rose-900/40">
            <div className="w-20 h-20 bg-rose-50 dark:bg-rose-950/40 rounded-full flex items-center justify-center mx-auto mb-4">
              <MdLock className="text-5xl text-rose-400" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
              Access Denied
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mb-4">
              You don't have permission to view Sales Invoices.
            </p>
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-lg p-3 text-left">
              <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide mb-1">
                Required Permission:
              </p>
              <p className="text-[12px] font-mono text-slate-700 dark:text-slate-300">
                Read Sale
              </p>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
        className="mx-auto w-full max-w-screen-2xl space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Sales Invoices
            </h1>
            <p className="max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Create new sale receipts and track payment history.
            </p>
          </div>
          {canCreateSale && !showForm && (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1ec2bc] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#1ec2bc]/20 transition hover:bg-[#18a29d] hover:-translate-y-0.5"
            >
              <MdAdd className="h-5 w-5" /> Create New Invoice
            </button>
          )}
        </div>

        <AnimatePresence>
          {canCreateSale && showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <Card className="border-l-[6px] border-l-[#1ec2bc] p-4 sm:p-5">
                <SectionHeader
                  title={editId ? "Edit Invoice" : "New Sales Invoice"}
                  description="Register a new sale for record keeping and reporting."
                  icon={<MdReceipt className="h-6 w-6 text-[#1ec2bc]" />}
                  action={
                    <button
                      type="button"
                      onClick={closeForm}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
                      title="Close"
                    >
                      <MdClose className="h-5 w-5" />
                    </button>
                  }
                />

                <div className="mt-3 mb-3 flex gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-800/50 w-fit">
                  <button
                    type="button"
                    onClick={() => setInvoiceSource("manual")}
                    className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12px] font-bold transition ${
                      invoiceSource === "manual"
                        ? "bg-white text-[#1ec2bc] shadow-sm dark:bg-slate-900"
                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                    }`}
                  >
                    <MdReceipt className="h-4 w-4" /> Manual Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceSource("booking")}
                    className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-[12px] font-bold transition ${
                      invoiceSource === "booking"
                        ? "bg-white text-[#1ec2bc] shadow-sm dark:bg-slate-900"
                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
                    }`}
                  >
                    <MdEventNote className="h-4 w-4" /> From Booking
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <SectionCard title="Customer Identification">
                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3">
                        <div className="min-w-0 flex-1 sm:min-w-[200px]">
                          <Field
                            label="Customer Name / Search"
                            required
                            className="min-w-0"
                          >
                            <div className="relative">
                              <input
                                type="text"
                                value={customerName}
                                onChange={handleCustomerNameChange}
                                onFocus={() =>
                                  customerName.trim().length >= 3 &&
                                  setShowCustomerDropdown(true)
                                }
                                onBlur={() =>
                                  setTimeout(
                                    () => setShowCustomerDropdown(false),
                                    200,
                                  )
                                }
                                placeholder="Search by customer name or mobile"
                                className={`h-8 w-full rounded-md border text-[12px] outline-none transition px-2.5 transition-colors ${
                                  customerId
                                    ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 font-bold text-emerald-800 dark:text-emerald-400"
                                    : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                                }`}
                              />
                              <MdSearch className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4 z-10" />
                              {showCustomerDropdown &&
                                matchingCustomers.length > 0 && (
                                  <ul className="absolute left-0 top-full z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-2xl border border-slate-300 bg-white py-1 shadow-xl ring-1 ring-slate-200/70 transition-colors dark:border-slate-700 dark:bg-slate-900">
                                    {matchingCustomers.map((c) => (
                                      <li
                                        key={c.id}
                                        onClick={() => handleSelectCustomer(c)}
                                        className="block w-full cursor-pointer px-3 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                                      >
                                        <p className="text-[12px] font-semibold text-slate-800 dark:text-slate-100">
                                          {c.customer_name}
                                        </p>
                                        <p className="text-[10px] text-slate-500">
                                          {c.mobile_number}
                                        </p>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                            </div>
                          </Field>
                        </div>
                        <Field
                          label="Mobile Number"
                          required
                          className="min-w-0 flex-1 sm:min-w-[200px]"
                        >
                          <input
                            type="tel"
                            value={mobileNumber}
                            onChange={handleMobileChange}
                            placeholder="Enter mobile..."
                            className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                          />
                        </Field>
                      </div>
                    </SectionCard>
                    <SectionCard title="Internal Reference">
                      <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
                        <Field
                          label="Receipt Number"
                          className="min-w-0 flex-1"
                        >
                          <input
                            type="text"
                            value={
                              editId
                                ? selectedSale?.receipt_no || "..."
                                : `${invoiceSource === "booking" ? BOOKING_RECEIPT_PREFIX : ""}${
                                    nextReceiptNo || "Loading..."
                                  }`
                            }
                            readOnly
                            className="h-8 w-full rounded-md border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-2.5 text-[12px] font-mono font-bold text-slate-500 dark:text-slate-400"
                          />
                        </Field>
                        <Field
                          label="Description / Note"
                          className="min-w-0 flex-1"
                        >
                          <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Internal remarks..."
                            className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20"
                          />
                        </Field>
                      </div>
                    </SectionCard>
                  </div>

                  {invoiceSource === "booking" && (
                    <SectionCard title="Select Booking">
                      {!customerId ? (
                        <p className="px-2 py-3 text-[12px] text-slate-500 dark:text-slate-400">
                          Search and select a customer above first to see their
                          bookings.
                        </p>
                      ) : bookingsLoading ? (
                        <p className="px-2 py-3 text-[12px] text-slate-500 dark:text-slate-400">
                          Loading bookings...
                        </p>
                      ) : customerBookings.length === 0 ? (
                        <p className="px-2 py-3 text-[12px] text-slate-500 dark:text-slate-400">
                          No bookings found for this customer.
                        </p>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {customerBookings.map((b) => (
                            <button
                              type="button"
                              key={b.id}
                              onClick={() => setSelectedBookingId(b.id)}
                              className={`rounded-xl border p-3 text-left transition ${
                                String(selectedBookingId) === String(b.id)
                                  ? "border-[#1ec2bc] bg-[#1ec2bc]/5 ring-2 ring-[#1ec2bc]/20 dark:bg-[#1ec2bc]/10 dark:ring-[#1ec2bc]/30"
                                  : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[12px] font-bold text-slate-800 dark:text-slate-200">
                                  #{b.booking_no || b.id}
                                </span>
                                <StatusChip
                                  label={(
                                    b.booking_status ||
                                    b.status ||
                                    "pending"
                                  ).toUpperCase()}
                                  tone={
                                    b.booking_status === "Completed" ||
                                    b.status === "completed"
                                      ? "emerald"
                                      : b.booking_status === "Rejected" ||
                                          b.status === "rejected"
                                        ? "rose"
                                        : "amber"
                                  }
                                />
                              </div>
                              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                {b.booking_date || b.created_at || ""}
                              </p>
                              {(b.payable ?? b.total_amount) != null && (
                                <p className="mt-1 text-[12px] font-semibold text-slate-700 dark:text-slate-200">
                                  PKR{" "}
                                  {Number(
                                    b.payable ?? b.total_amount,
                                  ).toLocaleString()}
                                </p>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                      {selectedBookingId && bookingDetailLoading && (
                        <p className="mt-2 px-2 text-[12px] text-slate-500 dark:text-slate-400">
                          Loading booking details...
                        </p>
                      )}
                    </SectionCard>
                  )}

                  <SectionCard title="Cart Items">
                    <div className="space-y-1.5">
                      <div className="hidden grid-cols-[180px_1fr_100px_80px_100px_50px] gap-3 px-3 sm:grid uppercase tracking-[0.18em] text-[10px] font-bold text-slate-500/80 dark:text-slate-400">
                        <div>Category</div>
                        <div>Select Item</div>
                        <div className="text-right">Price</div>
                        <div className="text-center">Qty</div>
                        <div className="text-right">Total</div>
                        <div></div>
                      </div>
                      {invoiceItems.map((row) => {
                        const availableItems = items.filter(
                          (i) =>
                            String(i.item_category_id) ===
                            String(row.categoryId),
                        );
                        return (
                          <div
                            key={row.id}
                            className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-2 transition-all duration-200 dark:border-slate-800 dark:bg-slate-900/40 sm:grid-cols-[180px_1fr_100px_80px_100px_50px] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
                          >
                            <div className="col-span-2 sm:col-span-1">
                              <SearchableSelect
                                label=""
                                value={row.categoryId}
                                onChange={(value) =>
                                  updateRow(row.id, "categoryId", value)
                                }
                                options={categories.map((c) => ({
                                  value: c.id,
                                  label: c.category_name,
                                }))}
                                placeholder="Category"
                              />
                              {row.categoryName && (
                                <p className="mt-0.5 px-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                                  {row.categoryName}
                                </p>
                              )}
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <SearchableSelect
                                label=""
                                value={row.itemId}
                                onChange={(value) =>
                                  updateRow(row.id, "itemId", value)
                                }
                                disabled={!row.categoryId}
                                options={availableItems.map((i) => ({
                                  value: i.id,
                                  label: `${i.item_name}${i.stock != null ? ` (Stock: ${i.stock})` : ""}`,
                                }))}
                                placeholder="Select Item"
                              />
                              {row.itemId &&
                                (() => {
                                  const selectedItem = items.find(
                                    (i) => String(i.id) === String(row.itemId),
                                  );
                                  if (!selectedItem) return null;
                                  const stock = Number(selectedItem.stock || 0);
                                  const isLow =
                                    stock <=
                                    Number(selectedItem.reorder_level || 0);
                                  return (
                                    <p
                                      className={`mt-0.5 px-1 text-[10px] font-semibold ${isLow ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"}`}
                                    >
                                      {isLow && "⚠ "}Remaining stock: {stock}
                                    </p>
                                  );
                                })()}
                            </div>
                            <input
                              type="number"
                              step="0.01"
                              value={row.price}
                              onChange={(e) =>
                                updateRow(row.id, "price", e.target.value)
                              }
                              placeholder="Price"
                              className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-right text-[12px] font-medium text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            />
                            <input
                              type="number"
                              min="1"
                              value={row.quantity}
                              onChange={(e) =>
                                updateRow(row.id, "quantity", e.target.value)
                              }
                              className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-center text-[12px] font-bold text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            />
                            <div className="rounded-xl bg-white/80 px-2 py-1.5 text-right text-[12px] font-black text-slate-800 ring-1 ring-slate-200/70 dark:bg-slate-900/80 dark:text-slate-200 dark:ring-slate-700/60">
                              PKR {Number(row.total || 0).toLocaleString()}
                            </div>
                            <div className="flex justify-end sm:justify-center">
                              <button
                                type="button"
                                onClick={() => removeRow(row.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-xl text-rose-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/20"
                                title="Remove Item"
                              >
                                <svg
                                  className="h-5 w-5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                  strokeWidth={1.8}
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      <div className="pt-1.5">
                        <button
                          type="button"
                          onClick={addRow}
                          className="group inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-1.5 text-[12px] font-bold text-slate-700 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#1ec2bc] hover:bg-[#1ec2bc]/5 hover:text-[#18a29d] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <MdAdd className="h-4 w-4 group-hover:rotate-90 transition duration-300" />{" "}
                          Add Line
                        </button>
                      </div>
                    </div>
                  </SectionCard>

                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4 items-start">
                    <SectionCard title="Financial Summary">
                      <div className="space-y-2 py-0.5">
                        <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          <span className="text-slate-500 dark:text-slate-400">
                            Gross Total
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            PKR {subTotal.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                          <span className="text-slate-500 dark:text-slate-400 text-xs flex-1">
                            Discount Amount
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            value={discount}
                            onChange={(e) => setDiscount(e.target.value)}
                            placeholder="0.00"
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-right text-[12px] font-bold text-slate-800 outline-none focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:w-32"
                          />
                        </div>
                        <div className="pt-1.5 flex justify-between items-center transition-colors">
                          <span className="font-black text-slate-700 dark:text-slate-300 text-sm">
                            TOTAL PAYABLE
                          </span>
                          <span className="text-lg font-black text-slate-900 dark:text-slate-100 font-mono tracking-tighter">
                            PKR {payable.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </SectionCard>
                    <SectionCard title="Settlement Details">
                      <div className="flex flex-col gap-3 py-0.5 sm:flex-row sm:flex-wrap sm:items-end sm:gap-4">
                        <Field
                          label="Payment Received"
                          className="min-w-0 flex-1 sm:min-w-[150px]"
                        >
                          <input
                            type="number"
                            value={givenAmount}
                            onChange={(e) => setGivenAmount(e.target.value)}
                            placeholder="0.00"
                            className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-black text-emerald-700 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-slate-800 dark:bg-slate-800 dark:text-emerald-400 dark:focus:bg-slate-700"
                          />
                        </Field>
                        <div className="min-w-0 flex-1 sm:min-w-[200px]">
                          {payable > 0 && givenAmount > 0 && (
                            <div
                              className={`p-2.5 rounded-xl border-2 flex items-center justify-between transition-colors ${
                                Number(givenAmount) >= payable
                                  ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-900/30"
                                  : "bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-900/30"
                              }`}
                            >
                              <div className="flex flex-col">
                                <span
                                  className={`text-[10px] font-black uppercase tracking-widest ${
                                    Number(givenAmount) >= payable
                                      ? "text-emerald-700 dark:text-emerald-400"
                                      : "text-rose-700 dark:text-rose-400"
                                  }`}
                                >
                                  {Number(givenAmount) >= payable
                                    ? "COMPLETE"
                                    : "PARTIAL DUE"}
                                </span>
                                <span
                                  className={`font-mono font-black text-lg ${
                                    Number(givenAmount) >= payable
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-rose-600 dark:text-rose-400"
                                  }`}
                                >
                                  PKR{" "}
                                  {Math.abs(
                                    Number(givenAmount) - payable,
                                  ).toLocaleString()}
                                </span>
                              </div>
                              <div
                                className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${
                                  Number(givenAmount) >= payable
                                    ? "bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200"
                                    : "bg-rose-200 dark:bg-rose-800 text-rose-800 dark:text-rose-200"
                                }`}
                              >
                                {Number(givenAmount) >= payable ? "✓" : "!"}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </SectionCard>
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={closeForm}
                      className="rounded-xl px-6 py-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                      {editId ? "Cancel edit" : "Discard Changes"}
                    </button>
                    <button
                      type="submit"
                      disabled={saving || selectedLoading || payable <= 0}
                      className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-xl bg-[#1ec2bc] px-6 py-2 text-sm font-black text-white shadow-lg shadow-[#1ec2bc]/20 transition hover:bg-[#18a29d] disabled:opacity-50 sm:min-w-[180px] sm:w-auto sm:px-8"
                    >
                      <MdReceipt className="h-5 w-5" />
                      {saving
                        ? "Saving..."
                        : editId
                          ? "Save & Sync"
                          : "Generate Invoice"}
                    </button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sales History Log — laid out to match Item Management's table (ItemPage) */}
        {/* ── Filters & Summary Card ─────────────────────────────────── */}
        <div className="overflow-visible relative rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          {" "}
          {/* Summary strip — now first */}
          <div className="grid grid-cols-2 gap-2.5 border-b border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-slate-800 dark:bg-slate-800/20 sm:grid-cols-4">
            <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Invoices
              </p>
              <p className="text-base font-black text-slate-800 dark:text-slate-100">
                {summaryLoading ? "…" : (summary?.invoice_count ?? 0)}
              </p>
            </div>
            <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Gross Total
              </p>
              <p className="text-base font-black text-slate-800 dark:text-slate-100">
                PKR {Number(summary?.total_sub_total ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Payable
              </p>
              <p className="text-base font-black text-slate-800 dark:text-slate-100">
                PKR {Number(summary?.total_payable ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Received
              </p>
              <p className="text-base font-black text-emerald-600 dark:text-emerald-400">
                PKR {Number(summary?.total_paid ?? 0).toLocaleString()}
              </p>
            </div>
          </div>
          {/* Filters — now second */}
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-2.5 dark:border-slate-800">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-md text-white"
              style={{ backgroundColor: PRIMARY }}
            >
              <MdSearch className="text-sm" />
            </span>
            <h3 className="text-[12px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
              Search &amp; Filter Sales
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-2.5 px-5 py-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Search (Receipt / Customer)">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="INV-24, Ali Khan..."
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-[11px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
            </Field>
            <Field label="From Date">
              <input
                type="date"
                value={filterFromDate}
                onChange={(e) => setFilterFromDate(e.target.value)}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-[11px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 [color-scheme:light] dark:[color-scheme:dark]"
              />
            </Field>
            <Field label="To Date">
              <input
                type="date"
                value={filterToDate}
                onChange={(e) => setFilterToDate(e.target.value)}
                className="h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-[11px] text-slate-800 outline-none transition focus:border-[#1ec2bc] focus:ring-2 focus:ring-[#1ec2bc]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 [color-scheme:light] dark:[color-scheme:dark]"
              />
            </Field>
            <Field label="Payment Status">
              <SearchableSelect
                label=""
                value={filterStatus}
                onChange={setFilterStatus}
                options={PAYMENT_STATUS_OPTIONS}
                placeholder="All"
              />
            </Field>
            <Field label="Customer">
              <SearchableSelect
                label=""
                value={filterCustomerId}
                onChange={setFilterCustomerId}
                options={customers.map((c) => ({
                  value: c.id,
                  label: c.customer_name,
                }))}
                placeholder="All customers"
              />
            </Field>
            <Field label="Category">
              <SearchableSelect
                label=""
                value={filterCategoryId}
                onChange={(v) => {
                  setFilterCategoryId(v);
                  setFilterItemId("");
                }}
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.category_name,
                }))}
                placeholder="All categories"
              />
            </Field>
            <Field label="Item">
              <SearchableSelect
                label=""
                value={filterItemId}
                onChange={setFilterItemId}
                options={items
                  .filter(
                    (i) =>
                      !filterCategoryId ||
                      String(i.item_category_id) === String(filterCategoryId),
                  )
                  .map((i) => ({ value: i.id, label: i.item_name }))}
                placeholder="All items"
              />
            </Field>
            <div className="flex items-end">
              <button
                type="button"
                onClick={clearFilters}
                disabled={!hasActiveFilters}
                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* ── Sales History Log ──────────────────────────────────────── */}
        <div className="overflow-visible relative rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: PRIMARY }}
              >
                <MdReceipt className="text-base" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Sales History Log
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {salesRecord.length} of {meta?.total ?? salesRecord.length}{" "}
                  invoices shown
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  dispatch(fetchSales(currentFilters));
                  dispatch(fetchSalesSummary(currentFilters));
                }}
                disabled={loading}
                title="Refresh"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:border-[#1ec2bc]/40 hover:bg-[#1ec2bc]/5 hover:text-[#149490] disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-[#4dd4cf]"
              >
                <MdRefresh
                  className={`text-base ${loading ? "animate-spin" : ""}`}
                />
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
                <p className="text-sm text-slate-400 dark:text-slate-500">
                  Syncing with master sales database...
                </p>
              </div>
            ) : (
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500">
                    <th className="w-12 px-5 py-3 font-semibold">#</th>
                    <th className="px-3 py-3 font-semibold">Receipt</th>
                    <th className="px-3 py-3 font-semibold">Customer</th>
                    <th className="px-3 py-3 font-semibold">Mobile</th>
                    <th className="px-3 py-3 font-semibold">Date</th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Grand Total
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Discount
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Payable
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Received
                    </th>
                    <th className="px-3 py-3 text-center font-semibold">
                      Status
                    </th>
                    <th className="px-5 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {salesRecord.map((s, index) => {
                    const rowNumber = index + 1;
                    const statusPayload =
                      s.status === "paid"
                        ? { label: "PAID", tone: "emerald" }
                        : s.status === "partially_paid"
                          ? { label: "PARTIAL", tone: "amber" }
                          : { label: "DUE", tone: "rose" };
                    const isFromBooking =
                      s.source === "booking" ||
                      String(s.receipt_no || "").startsWith(
                        BOOKING_RECEIPT_PREFIX,
                      );

                    return (
                      <tr
                        key={s.id}
                        className={`group text-slate-600 transition-colors hover:bg-slate-50/80 dark:text-slate-300 dark:hover:bg-slate-800/40 ${
                          editId === s.id
                            ? "bg-slate-50 dark:bg-slate-800/50"
                            : ""
                        }`}
                      >
                        <td className="px-5 py-3 font-mono text-xs text-slate-400 dark:text-slate-500">
                          {String(rowNumber).padStart(2, "0")}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="font-mono text-xs font-semibold"
                              style={{ color: PRIMARY }}
                            >
                              {s.receipt_no}
                            </span>
                            {isFromBooking && (
                              <span
                                className="inline-flex items-center gap-0.5 rounded-full bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/30 px-1.5 py-0.5 text-[9px] font-bold uppercase text-violet-700 dark:text-violet-400"
                                title="Created from a booking"
                              >
                                <MdEventNote className="h-2.5 w-2.5" /> Booking
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-medium text-slate-800 dark:text-slate-100">
                            {s.customer_name || "Walk-in Customer"}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-400 dark:text-slate-500">
                          {s.mobile || "—"}
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-400 dark:text-slate-500">
                          {s.created_at
                            ? new Date(s.created_at).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                },
                              )
                            : "Recently"}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-500 dark:text-slate-400">
                          PKR {Number(s.sub_total || 0).toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-500 dark:text-slate-400">
                          PKR {Number(s.discount || 0).toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-slate-800 dark:text-slate-100">
                          PKR {Number(s.payable || 0).toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                          PKR {Number(s.paid || 0).toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <StatusChip
                            label={statusPayload.label}
                            tone={statusPayload.tone}
                          />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex justify-end gap-2 opacity-80 transition-opacity group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => handlePrint(s)}
                              disabled={printingId === s.id}
                              title="Print invoice"
                              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <MdPrint className="text-[15px]" />
                            </button>
                            {canUpdateSale && (
                              <ActionButton
                                label="Edit"
                                tone="slate"
                                onClick={() => handleEdit(s)}
                              />
                            )}
                            {canDeleteSale && (
                              <ActionButton
                                label="Delete"
                                tone="rose"
                                onClick={() => handleDelete(s.id)}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {salesRecord.length > 0 && (
                    <tr className="border-t-2 border-slate-200 bg-slate-50/80 font-bold dark:border-slate-700 dark:bg-slate-800/60">
                      <td
                        colSpan={4}
                        className="px-5 py-3 text-right text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400"
                      >
                        Total (all filtered results)
                      </td>
                      <td className="px-3 py-3 text-right text-slate-800 dark:text-slate-100">
                        PKR{" "}
                        {Number(summary?.total_payable ?? 0).toLocaleString()}
                      </td>
                      <td className="px-3 py-3 text-right text-emerald-600 dark:text-emerald-400">
                        PKR {Number(summary?.total_paid ?? 0).toLocaleString()}
                      </td>
                      <td colSpan={2}></td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

          {/* adjust meta.total / meta.totalPages paths below once confirmed */}
          {(meta?.totalPages ?? 1) > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 dark:border-slate-800">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map(
                  (p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`h-7 w-7 rounded-md text-xs font-semibold transition ${
                        p === page
                          ? "bg-[#1ec2bc] text-white"
                          : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}
              </div>
              <button
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                disabled={page >= meta.totalPages}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </PageShell>
  );
}