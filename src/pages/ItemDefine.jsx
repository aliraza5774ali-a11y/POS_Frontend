import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { MdAdd, MdClose, MdRefresh, MdInventory2, MdLocalOffer, MdDescription, MdImage, MdCheckCircle } from "react-icons/md";
import usePermissions from "../hooks/usePermissions"; // adjust path to match your project
import { fetchItems, createItem, updateItem, deleteItem, clearItemError } from "../features/items/itemsSlice";

// Adjust these import paths/action names to match your existing slices
import { fetchCategories } from "../features/category/categorySlice";
import { fetchSubcategories } from "../features/subCategory/subCategorySlice";
import { fetchManufacturers } from "../features/manufacturer/manufacturerSlice";
import { fetchSuppliers } from "../features/supplier/supplierSlice";
import { fetchItemTypes } from "../features/itemType/itemTypeSlice";
import { fetchShelves } from "../features/itemShelve/itemShelveSlice";
import { fetchItemUnits } from "../features/ItemUnit/itemUnitSlice";
import { fetchBusinessUnits } from "../features/businessUnit/businessUnitSlice"; // adjust path/name to match your project

// ── Design system pieces (teal-on-white brand theme, light + dark mode) ────
// Primary: #1ec2bc (teal)  |  Secondary: #ffffff (white)

const PRIMARY = "#1ec2bc";
const PRIMARY_HOVER = "#18a29d"; // slightly darker teal for hover states
const PRIMARY_SOFT = "#1ec2bc1a"; // ~10% opacity teal, for soft rings/backgrounds

function resolveImageUrl(url) {
  if (!url) return "";
  if (url.startsWith("http")) return url; // already full URL from backend
  return `http://localhost:5000${url}`;   // relative path, prefix it
}

function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none p-5 ${className}`}
    >
      {(title || action) && (
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
        style={{ backgroundColor: PRIMARY }}
      >
        <Icon className="text-[15px]" />
      </span>
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">{title}</p>
        {description && <p className="text-[11px] text-slate-400 dark:text-slate-500">{description}</p>}
      </div>
    </div>
  );
}

function Field({ label, required, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}

const controlBase =
  "w-full rounded-lg border border-slate-200 bg-slate-50/60 text-[12.5px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:placeholder:text-slate-500 dark:focus:bg-slate-800";

// Focus ring/border use the brand primary teal instead of slate.
const controlFocusStyle = {
  "--tw-ring-color": PRIMARY_SOFT,
};

// Native <select>/<option> popups don't reliably inherit Tailwind's text/bg
// utility classes across browsers — this can make option text invisible
// (e.g. light text rendered on the OS's light native popup). Force explicit
// colors on the select itself and on every <option>.
const selectBase = `${controlBase} [color-scheme:light] dark:[color-scheme:dark]`;
const optionBase = "bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-200";

function FocusableWrapper({ children }) {
  // Applies the teal focus-within ring/border to any control inside it.
  return (
    <div
      className="rounded-lg transition focus-within:ring-2"
      style={controlFocusStyle}
    >
      {children}
    </div>
  );
}

function SelectField({ label, required, value, onChange, options, placeholder }) {
  return (
    <Field label={label} required={required}>
      <FocusableWrapper>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`h-9 px-2.5 ${selectBase}`}
        >
          <option value="" className={optionBase}>{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value} className={optionBase}>
              {o.label}
            </option>
          ))}
        </select>
      </FocusableWrapper>
    </Field>
  );
}

function CompactInput({ label, value, onChange, placeholder, suffix }) {
  return (
    <Field label={label}>
      <FocusableWrapper>
        <div className="relative">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={`h-9 px-2.5 pr-11 ${controlBase}`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[9px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            {suffix}
          </span>
        </div>
      </FocusableWrapper>
    </Field>
  );
}

function StatusToggle({ enabled, onChange, label, description }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 dark:border-slate-700 dark:bg-slate-800/60">
      <div>
        <p className="text-[13px] font-medium text-slate-800 dark:text-slate-100">{label}</p>
        <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        aria-pressed={enabled}
        onClick={() => onChange(!enabled)}
        className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors bg-slate-300 dark:bg-slate-700"
        style={enabled ? { backgroundColor: PRIMARY } : undefined}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

function BarcodeIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
      <path strokeLinecap="round" d="M4 5v14M7 5v14M10 5v14M13 5v10M16 5v14M19 5v14" />
    </svg>
  );
}

function BarcodeField({ value, onChange, scanned, onScanDetected }) {
  const lastKeyTimeRef = useRef(0);
  const keyGapsRef = useRef([]);

  function handleKeyDown(e) {
    const now = Date.now();
    const gap = lastKeyTimeRef.current ? now - lastKeyTimeRef.current : 0;
    lastKeyTimeRef.current = now;

    if (e.key === "Enter" || e.key === "Tab") {
      if (e.key === "Enter") e.preventDefault();
      const gaps = keyGapsRef.current;
      const isFastBurst = gaps.length >= 3 && gaps.every((g) => g > 0 && g < 50);
      keyGapsRef.current = [];
      if (isFastBurst && value.trim()) onScanDetected?.(value.trim());
      return;
    }

    if (gap > 0) {
      const gaps = keyGapsRef.current;
      gaps.push(gap);
      if (gaps.length > 15) gaps.shift();
    }
  }

  return (
    <Field label="Barcode">
      <div className="relative">
        <input
          id="item-barcode-input"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Scan or type barcode"
          autoComplete="off"
          className={`h-9 pl-2.5 pr-9 ${controlBase} ${
            scanned ? "!border-emerald-400 !ring-2 !ring-emerald-100 dark:!ring-emerald-900/40" : ""
          }`}
          style={!scanned ? controlFocusStyle : undefined}
        />
        <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
          <BarcodeIcon className={`h-3.5 w-3.5 ${scanned ? "text-emerald-500" : "text-slate-400 dark:text-slate-500"}`} />
        </span>
      </div>
      <p className={`mt-1 text-[10px] font-medium ${scanned ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-slate-500"}`}>
        {scanned ? "Scanned ✓" : "Click here to type, or just scan anytime"}
      </p>
    </Field>
  );
}

function generateRandomBarcode() {
  // 12-digit numeric barcode, EAN-13-style body (no check digit calc)
  let code = ''
  for (let i = 0; i < 12; i++) {
    code += Math.floor(Math.random() * 10)
  }
  return code
}

function StatusChip({ label, tone }) {
  const styles = {
    slate: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[tone] || styles.slate}`}>
      {label}
    </span>
  );
}

function ItemImagePlaceholder() {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
      <svg className="h-5 w-5 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3 9.75h18M3 6.75A2.25 2.25 0 015.25 4.5h13.5A2.25 2.25 0 0121 6.75v10.5A2.25 2.25 0 0118.75 19.5H5.25A2.25 2.25 0 013 17.25V6.75z"
        />
      </svg>
    </div>
  );
}

// ── Hardware barcode scanner support (pure front-end, no API) ──────────────

const SCAN_MAX_GAP_MS = 50;
const SCAN_MIN_LENGTH = 4;
const SCAN_IDLE_RESET_MS = 300;

function isEditableElement(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

function useGlobalBarcodeScanner({ enabled, barcodeInputId, onScan }) {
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
      const barcodeEl = document.getElementById(barcodeInputId);

      if (activeEl === barcodeEl) return;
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
  }, [enabled, barcodeInputId, onScan]);
}

function createEmptyForm() {
  return {
    item_category_id: "",
    item_type_id: "",
    item_subcategory_id: "",
    item_name: "",
    manufacturer_id: "",
    supplier_id: "",
    business_unit_id: "",
    purchase_price: "",
    sale_price: "",
    opening_stock: "",
    barcode: "",
    details: "",
    shelve_location_id: "",
    item_unit_id: "",
    per_unit: "",
    reorder_level: "",
    is_enable: true,
    image_name: "",
    image_file: null,
    image_preview: "",
  };
}

export default function ItemPage() {
  const dispatch = useDispatch();
  const { can, canAny } = usePermissions();

  const canRead = can("ACCESS.ITEMS.READ");
  const canCreate = can("ACCESS.ITEMS.CREATE");
  const canUpdate = can("ACCESS.ITEMS.UPDATE");
  const canDelete = can("ACCESS.ITEMS.DELETE");
  const canSeeActionsColumn = canAny(["ACCESS.ITEMS.UPDATE", "ACCESS.ITEMS.DELETE"]);

  const { items, loading, saving, error } = useSelector((state) => state.items);

  const categories = useSelector((state) => state.categories?.items ?? []);
  const subcategories = useSelector((state) => state.subcategories?.items ?? []);
  const manufacturers = useSelector((state) => state.manufacturers?.items ?? []);
  const suppliers = useSelector((state) => state.suppliers?.items ?? []);
  const itemTypes = useSelector((state) => state.itemTypes?.items ?? []);
  const shelves = useSelector((state) => state.shelves?.items ?? []);
  const itemUnits = useSelector((state) => state.itemUnits?.items ?? []);
  const businessUnits = useSelector((state) => state.businessUnits?.items ?? []);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(createEmptyForm);
  const [editId, setEditId] = useState(null);
  const [barcodeScanned, setBarcodeScanned] = useState(false);
  const scanFlashTimeoutRef = useRef(null);

  const [selectedBranch, setSelectedBranch] = useState("");
  const subcategoryOptions = subcategories.filter(
    (sc) => String(sc.category_id ?? sc.item_category_id) === String(form.item_category_id)
  );

  useEffect(() => {
    if (canRead) dispatch(fetchItems({ business_unit_id: selectedBranch || undefined }));
  }, [dispatch, canRead, selectedBranch]);

  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchSubcategories());
    dispatch(fetchManufacturers());
    dispatch(fetchSuppliers());
    dispatch(fetchItemTypes());
    dispatch(fetchShelves());
    dispatch(fetchItemUnits());
    dispatch(fetchBusinessUnits());
  }, [dispatch]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearItemError());
    }
  }, [error, dispatch]);

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleBarcodeScanned(code) {
    updateField("barcode", code);
    setBarcodeScanned(true);
    window.clearTimeout(scanFlashTimeoutRef.current);
    scanFlashTimeoutRef.current = window.setTimeout(() => setBarcodeScanned(false), 1200);
    document.getElementById("item-name-input")?.focus();
  }

  useGlobalBarcodeScanner({
    enabled: showForm,
    barcodeInputId: "item-barcode-input",
    onScan: handleBarcodeScanned,
  });

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setForm((current) => ({
      ...current,
      image_name: file.name,
      image_file: file,
      image_preview: URL.createObjectURL(file),
    }));
  }

  function removeSelectedImage() {
    setForm((current) => ({ ...current, image_name: "", image_file: null, image_preview: "" }));
    const fileInput = document.getElementById("item-image-input");
    if (fileInput) fileInput.value = "";
  }

  function openNewForm() {
    setForm(createEmptyForm());
    setEditId(null);
    setShowForm(true);
  }

  function closeForm() {
    setForm(createEmptyForm());
    setEditId(null);
    setShowForm(false);
  }

  function handleEdit(item) {
    setEditId(item.id);
    setForm({
      item_category_id: item.item_category_id || "",
      item_type_id: item.item_type_id || "",
      item_subcategory_id: item.item_subcategory_id || "",
      item_name: item.item_name || "",
      manufacturer_id: item.manufacturer_id || "",
      supplier_id: item.supplier_id || "",
      business_unit_id: item.business_unit_id || "",
      purchase_price: item.purchase_price || "",
      sale_price: item.sale_price || "",
      opening_stock: item.stock || "",
      barcode: item.label_barcode || "",
      details: item.details || "",
      shelve_location_id: item.shelve_location_id || "",
      item_unit_id: item.item_unit_id || "",
      per_unit: item.per_unit || "",
      reorder_level: item.reorder_level || "",
      is_enable: item.is_enable === 1 || item.is_enable === true,
      image_name: "",
      image_file: null,
      image_preview: item.item_image_url || "",
    });
    setShowForm(true);
  }

  async function handleDelete(id) {
    const result = await dispatch(deleteItem(id));
    if (deleteItem.fulfilled.match(result)) {
      if (editId === id) closeForm();
      toast.success("Item deleted successfully.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.item_category_id || !form.item_name.trim()) return;

    const formData = new FormData();

    formData.append("item_category_id", form.item_category_id);
    formData.append("item_type_id", form.item_type_id);
    formData.append("item_subcategory_id", form.item_subcategory_id);
    formData.append("item_name", form.item_name.trim());

    formData.append("manufacturer_id", form.manufacturer_id);
    formData.append("supplier_id", form.supplier_id);
    formData.append("business_unit_id", form.business_unit_id);

    formData.append("purchase_price", parseFloat(form.purchase_price) || 0);
    formData.append("sale_price", parseFloat(form.sale_price) || 0);
    formData.append("stock", parseFloat(form.opening_stock) || 0);

    formData.append("label_barcode", form.barcode);
    formData.append("details", form.details);

    formData.append("shelve_location_id", form.shelve_location_id);
    formData.append("item_unit_id", form.item_unit_id);
    formData.append("per_unit", form.per_unit);
    formData.append("reorder_level", parseFloat(form.reorder_level) || 0);

    formData.append("is_enable", form.is_enable ? 1 : 0);

    if (form.image_file) {
      formData.append("image", form.image_file);
    }

    if (editId) {
      const result = await dispatch(updateItem({ id: editId, payload: formData }));
      if (updateItem.fulfilled.match(result)) {
        toast.success("Item updated successfully.");
        closeForm();
      }
    } else {
      const result = await dispatch(createItem(formData));
      if (createItem.fulfilled.match(result)) {
        toast.success("Item created successfully.");
        closeForm();
      }
    }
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
            <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100 sm:text-2xl">Item Management</h1>
            <p className="text-sm text-slate-400 dark:text-slate-500">Manage your inventory, pricing, and stock levels.</p>
          </div>
          {!showForm && canCreate && (
            <button
              onClick={openNewForm}
              className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors"
              style={{ backgroundColor: PRIMARY }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = PRIMARY_HOVER)}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = PRIMARY)}
            >
              <MdAdd className="text-base" /> New Item
            </button>
          )}
        </div>

        {showForm && (canCreate || (editId && canUpdate)) ? (
          <Card
            title={editId ? "Update Item Details" : "New Item Registration"}
            subtitle="Fill the core item information, pricing, details, image, and status."
            action={
              <button
                onClick={closeForm}
                className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <MdClose className="text-sm" /> Close
              </button>
            }
          >
            <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_300px]">
              {/* Left: main form fields */}
              <div className="space-y-6">
                <section className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <SectionHeading icon={MdInventory2} title="Basic information" />
                  <div className="grid gap-3 md:grid-cols-3">
                    <SelectField
                      label="Item type"
                      value={form.item_type_id}
                      onChange={(v) => updateField("item_type_id", v)}
                      options={itemTypes.map((t) => ({ value: t.id, label: t.type_name }))}
                      placeholder="Select item type"
                    />
                    <SelectField
                      label="Item category"
                      required
                      value={form.item_category_id}
                      onChange={(v) => updateField("item_category_id", v)}
                      options={categories.map((c) => ({ value: c.id, label: c.category_name }))}
                      placeholder="Select category"
                    />
                    <SelectField
                      label="Sub-category"
                      value={form.item_subcategory_id}
                      onChange={(v) => updateField("item_subcategory_id", v)}
                      options={subcategoryOptions.map((s) => ({ value: s.id, label: s.sub_category_name }))}
                      placeholder="Select sub-category"
                    />
                    <SelectField
                      label="Branch"
                      required
                      value={form.business_unit_id}
                      onChange={(v) => updateField("business_unit_id", v)}
                      options={businessUnits.map((b) => ({ value: b.id, label: b.business_name }))}
                      placeholder="Select branch"
                    />
                    <Field label="Item name" required className="md:col-span-2">
                      <FocusableWrapper>
                        <input
                          id="item-name-input"
                          type="text"
                          value={form.item_name}
                          onChange={(e) => updateField("item_name", e.target.value)}
                          placeholder="Enter item name"
                          className={`h-9 px-2.5 ${controlBase}`}
                        />
                      </FocusableWrapper>
                    </Field>
                  </div>
                </section>

                <section className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <SectionHeading icon={MdLocalOffer} title="Supplier & pricing" />
                  <div className="grid gap-3 md:grid-cols-3">
                    <SelectField
                      label="Manufacturer"
                      value={form.manufacturer_id}
                      onChange={(v) => updateField("manufacturer_id", v)}
                      options={manufacturers.map((m) => ({ value: m.id, label: m.manufacturer_name }))}
                      placeholder="Select manufacturer"
                    />
                    <SelectField
                      label="Supplier"
                      value={form.supplier_id}
                      onChange={(v) => updateField("supplier_id", v)}
                      options={suppliers.map((s) => ({ value: s.id, label: s.supplier_name }))}
                      placeholder="Select supplier"
                    />
                    <div>
                      <BarcodeField
                        value={form.barcode}
                        onChange={(v) => updateField("barcode", v)}
                        scanned={barcodeScanned}
                        onScanDetected={handleBarcodeScanned}
                      />
                      <button
                        type="button"
                        onClick={() => updateField("barcode", generateRandomBarcode())}
                        className="mt-1 text-[10px] font-medium hover:underline"
                        style={{ color: PRIMARY_HOVER }}
                      >
                        Generate random barcode
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <CompactInput label="Purchase price" value={form.purchase_price} onChange={(v) => updateField("purchase_price", v)} placeholder="0.00" suffix="PKR" />
                    <CompactInput label="Sale price" value={form.sale_price} onChange={(v) => updateField("sale_price", v)} placeholder="0.00" suffix="PKR" />
                    <CompactInput label="Opening stock" value={form.opening_stock} onChange={(v) => updateField("opening_stock", v)} placeholder="0" suffix="units" />
                  </div>
                </section>

                <section className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <SectionHeading icon={MdDescription} title="Description & details" />
                  <div className="grid gap-3 md:grid-cols-3">
                    <Field label="Description" className="md:col-span-2">
                      <FocusableWrapper>
                        <textarea
                          rows={2}
                          value={form.details}
                          onChange={(e) => updateField("details", e.target.value)}
                          placeholder="Enter item description..."
                          className={`px-2.5 py-2 ${controlBase}`}
                        />
                      </FocusableWrapper>
                    </Field>
                    <SelectField
                      label="Store location"
                      value={form.shelve_location_id}
                      onChange={(v) => updateField("shelve_location_id", v)}
                      options={shelves.map((loc) => ({ value: loc.id, label: `${loc.shelf_name_code} (${loc.description})` }))}
                      placeholder="Select location"
                    />
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <SelectField
                      label="Item unit"
                      value={form.item_unit_id}
                      onChange={(v) => updateField("item_unit_id", v)}
                      options={itemUnits.map((u) => ({ value: u.id, label: u.unit_name }))}
                      placeholder="Select unit"
                    />
                    <CompactInput label="Per unit" value={form.per_unit} onChange={(v) => updateField("per_unit", v)} placeholder="0" suffix="pack" />
                    <CompactInput label="Reorder level" value={form.reorder_level} onChange={(v) => updateField("reorder_level", v)} placeholder="0" suffix="units" />
                  </div>
                </section>
              </div>

              {/* Right: sticky sidebar — image, status, actions */}
              <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
                <section className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <SectionHeading icon={MdImage} title="Product image" />
                  <div className="overflow-hidden rounded-lg border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60">
                    {form.image_preview ? (
                      <div className="relative">
                        <img src={form.image_preview} alt="Selected item preview" className="h-40 w-full object-contain p-2" />
                        <button
                          type="button"
                          onClick={removeSelectedImage}
                          className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-400"
                        >
                          <MdClose className="text-sm" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex h-40 items-center justify-center text-center text-[10px] font-medium text-slate-400 dark:text-slate-500">
                        Image preview
                      </div>
                    )}
                  </div>
                  <label
                    className="mt-3 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                    style={{ "--tw-border-opacity": 1 }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = PRIMARY)}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = "")}
                  >
                    <input id="item-image-input" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <MdAdd className="text-base" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-slate-700 dark:text-slate-200">
                        {form.image_preview ? "Change image" : "Upload image"}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-400 dark:text-slate-500">
                        {form.image_name || "PNG, JPG up to 10MB"}
                      </p>
                    </div>
                  </label>
                </section>

                <section className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <SectionHeading icon={MdCheckCircle} title="Status" />
                  <StatusToggle
                    enabled={form.is_enable}
                    onChange={(v) => updateField("is_enable", v)}
                    label="Item status"
                    description="Active items remain available across the system."
                  />
                </section>

                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                    style={{ backgroundColor: PRIMARY }}
                    onMouseEnter={(e) => !saving && (e.currentTarget.style.backgroundColor = PRIMARY_HOVER)}
                    onMouseLeave={(e) => !saving && (e.currentTarget.style.backgroundColor = PRIMARY)}
                  >
                    {saving ? "Saving..." : editId ? "Update item" : "Save item"}
                  </button>
                  <button
                    type="button"
                    onClick={closeForm}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {editId ? "Cancel edit" : "Clear form"}
                  </button>
                </div>
              </div>
            </form>
          </Card>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
            {/* Table header bar */}
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: PRIMARY }}
                >
                  <MdInventory2 className="text-base" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Item Records</h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {items.length} {items.length === 1 ? "item" : "items"} currently in inventory
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <FocusableWrapper>
                  <select
                    value={selectedBranch}
                    onChange={(e) => setSelectedBranch(e.target.value)}
                    className={`h-9 px-2.5 w-full sm:w-44 ${selectBase}`}
                  >
                    <option value="" className={optionBase}>All branches</option>
                    {businessUnits.map((b) => (
                      <option key={b.id} value={b.id} className={optionBase}>
                        {b.business_name}
                      </option>
                    ))}
                  </select>
                </FocusableWrapper>
                <button
                  onClick={() => dispatch(fetchItems({ business_unit_id: selectedBranch || undefined }))}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <MdRefresh className="text-sm" /> Refresh
                </button>
              </div>
            </div>

            {/* Table body */}
            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex flex-col items-center gap-2 py-16">
                  <span
                    className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 dark:border-slate-700"
                    style={{ borderTopColor: PRIMARY }}
                  />
                  <p className="text-sm text-slate-400 dark:text-slate-500">Loading items...</p>
                </div>
              ) : (
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500">
                      <th className="w-10 px-5 py-3 font-semibold">#</th>
                      <th className="px-3 py-3 font-semibold">Item Details</th>
                      <th className="px-3 py-3 font-semibold">Category</th>
                      <th className="px-3 py-3 font-semibold">Price</th>
                      <th className="px-3 py-3 font-semibold">Stock</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      {canSeeActionsColumn && <th className="px-5 py-3 text-right font-semibold">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {items.map((item, index) => {
                      const isLowStock = Number(item.stock || 0) <= Number(item.reorder_level || 0);
                      const isActive = item.is_enable === 1 || item.is_enable === true;
                      return (
                        <tr
                          key={item.id}
                          className="group text-slate-600 transition-colors hover:bg-slate-50/80 dark:text-slate-300 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-5 py-3 font-mono text-xs text-slate-400 dark:text-slate-500">
                            {String(index + 1).padStart(2, "0")}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-3">
                              {item.item_image_url ? (
                                <img
                                  src={resolveImageUrl(item.item_image_url)}
                                  alt={item.item_name}
                                  className="h-11 w-11 shrink-0 rounded-xl border border-slate-100 object-cover dark:border-slate-800"
                                />
                              ) : (
                                <div className="shrink-0">
                                  <ItemImagePlaceholder />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-medium text-slate-800 dark:text-slate-100">{item.item_name}</p>
                                <p className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                                  <BarcodeIcon className="h-3 w-3 shrink-0" />
                                  {item.label_barcode || "No barcode"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className="inline-flex rounded-md px-2.5 py-1 text-xs font-medium"
                              style={{ backgroundColor: PRIMARY_SOFT, color: PRIMARY_HOVER }}
                            >
                              {item.category_name || "Uncategorized"}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-semibold text-slate-800 dark:text-slate-100">
                            {Number(item.sale_price || 0).toLocaleString()}
                            <span className="ml-1 text-[10px] font-medium text-slate-400 dark:text-slate-500">PKR</span>
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 font-semibold ${
                                isLowStock ? "text-rose-600 dark:text-rose-400" : "text-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {isLowStock && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />}
                              {item.stock || 0}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <StatusChip label={isActive ? "Active" : "Inactive"} tone={isActive ? "emerald" : "rose"} />
                          </td>
                          {canSeeActionsColumn && (
                            <td className="px-5 py-3 text-right">
                              <div className="flex justify-end gap-2 opacity-80 transition-opacity group-hover:opacity-100">
                                {canUpdate && (
                                  <button
                                    onClick={() => handleEdit(item)}
                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = PRIMARY)}
                                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = "")}
                                  >
                                    Edit
                                  </button>
                                )}
                                {canDelete && (
                                  <button
                                    onClick={() => handleDelete(item.id)}
                                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                    {items.length === 0 && (
                      <tr>
                        <td colSpan={canSeeActionsColumn ? 7 : 6} className="py-16 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <span
                              className="flex h-12 w-12 items-center justify-center rounded-full"
                              style={{ backgroundColor: PRIMARY_SOFT, color: PRIMARY }}
                            >
                              <MdInventory2 className="text-2xl" />
                            </span>
                            <p className="text-sm text-slate-400 dark:text-slate-500">
                              No items found. Use "New Item" above to add one.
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
        )}
      </main>
    </div>
  );
}