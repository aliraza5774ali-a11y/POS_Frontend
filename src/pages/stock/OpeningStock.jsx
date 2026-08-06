import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  MdRefresh,
  MdSearch,
  MdAdd,
  MdVisibility,
  MdDeleteOutline,
  MdInventory2,
  MdCategory,
  MdStorefront,
  MdQrCode2,
  MdBarChart,
  MdAttachMoney,
} from "react-icons/md";
import usePermissions from "../../hooks/usePermissions";
import { confirmAction } from "../../components/ui/ConfimDialog.jsx";
import SearchableSelect from "../../components/ui/SearchableSelect";
import {
  fetchOpeningStocks,
  fetchOpeningStockById,
  createOpeningStock,
  deleteOpeningStock,
  fetchBusinessUnits,
  fetchUnits,
  clearOpeningStockError,
  clearSelectedOpeningStock,
} from "../../features/openingStock/openingStockSlice";
import { fetchItems } from "../../features/items/itemsSlice";
import { fetchCategories } from "../../features/category/categorySlice";
import { SkeletonRow, EmptyState, money, fmtDate } from "../../components/ui/OpeningStockUi.jsx";
import CreateOpeningStockModal from "../../components/layout/OpeningStockModel.jsx";
import ViewOpeningStockDrawer from "../../components/layout/ViewOpeningStockDrawer.jsx";

const PRIMARY = "#1ec2bc";

const PERMISSIONS = {
  READ: "ACCESS.OPENING_STOCK.READ",
  CREATE: "ACCESS.OPENING_STOCK.CREATE",
  DELETE: "ACCESS.OPENING_STOCK.DELETE",
  VIEW: "ACCESS.OPENING_STOCK.VIEW",
};

function StatCard({ icon: Icon, title, value, caption, loading }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">{title}</span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1ec2bc]/10 text-[#149490]">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      {loading ? (
        <div className="mt-3 h-7 w-20 animate-pulse rounded bg-slate-100" />
      ) : (
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      )}
      {caption && <p className="mt-1 text-xs text-slate-400">{caption}</p>}
    </div>
  );
}

function PageCard({ title, subtitle, action, children }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/60">
      {(title || action) && (
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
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

export default function OpeningStockPage() {
  const dispatch = useDispatch();
  const { can } = usePermissions();

  const canRead = can(PERMISSIONS.READ);
  const canCreate = can(PERMISSIONS.CREATE);
  const canDelete = can(PERMISSIONS.DELETE);
  const canView = can(PERMISSIONS.VIEW);

  const {
    items: entries,
    meta,
    loading,
    saving,
    deletingId,
    error,
    selected,
    selectedLoading,
    businessUnits,
    units,
  } = useSelector((state) => state.openingStock);
  const { items: catalogItems } = useSelector((state) => state.items);
  const { items: categories } = useSelector((state) => state.categories);

  const [search, setSearch] = useState("");
  const [businessUnitFilter, setBusinessUnitFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);

  const [itemRows, setItemRows] = useState([]);
  const [itemRowsLoading, setItemRowsLoading] = useState(false);

  const queryParams = useMemo(
    () => ({
      search: search || undefined,
      business_unit_id: businessUnitFilter || undefined,
      category_id: categoryFilter || undefined,
      item_id: itemFilter || undefined,
      stock_date: dateFilter || undefined,
      page,
      limit: meta.limit,
    }),
    [search, businessUnitFilter, categoryFilter, itemFilter, dateFilter, page, meta.limit]
  );

  const loadEntries = useCallback(() => {
    if (canRead) dispatch(fetchOpeningStocks(queryParams));
  }, [dispatch, canRead, queryParams]);

  useEffect(() => {
    if (canRead) {
      dispatch(fetchBusinessUnits());
      dispatch(fetchUnits());
      dispatch(fetchItems());
      dispatch(fetchCategories());
    }
  }, [dispatch, canRead]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearOpeningStockError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    let ignore = false;

    async function loadItemRows() {
      if (!entries.length) {
        setItemRows([]);
        return;
      }
      setItemRowsLoading(true);
      try {
        const details = await Promise.all(entries.map((e) => dispatch(fetchOpeningStockById(e.id)).unwrap()));
        if (ignore) return;
        const rows = details.flatMap((entry) =>
          (entry.items || []).map((it) => ({
            rowKey: `${entry.id}-${it.id}`,
            entryId: entry.id,
            stock_date: entry.stock_date,
            remarks: entry.remarks,
            business_unit_id: entry.business_unit_id,
            business_unit_name: entry.business_unit_name,
            item_id: it.item_id,
            item_name: it.item_name,
            label_barcode: it.label_barcode,
            item_category_id: it.item_category_id,
            item_unit_id: it.item_unit_id,
            qty: Number(it.qty) || 0,
            current_global_stock: it.current_global_stock,
          }))
        );
        setItemRows(rows);
      } catch {
        if (!ignore) setItemRows([]);
      } finally {
        if (!ignore) setItemRowsLoading(false);
      }
    }

    loadItemRows();
    return () => {
      ignore = true;
    };
  }, [dispatch, entries]);

  const categoryNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.category_name])),
    [categories]
  );

  const filteredItemRows = useMemo(() => {
    return itemRows.filter((row) => {
      if (categoryFilter && String(row.item_category_id) !== String(categoryFilter)) return false;
      if (itemFilter && String(row.item_id) !== String(itemFilter)) return false;
      if (businessUnitFilter && String(row.business_unit_id) !== String(businessUnitFilter)) return false;
      return true;
    });
  }, [itemRows, categoryFilter, itemFilter, businessUnitFilter]);

  const ITEM_PAGE_SIZE = 20;
  const [itemPage, setItemPage] = useState(1);

  useEffect(() => {
    setItemPage(1);
  }, [search, businessUnitFilter, categoryFilter, itemFilter, dateFilter, itemRows]);

  const itemTotalPages = Math.max(1, Math.ceil(filteredItemRows.length / ITEM_PAGE_SIZE));
  const pagedItemRows = useMemo(
    () => filteredItemRows.slice((itemPage - 1) * ITEM_PAGE_SIZE, itemPage * ITEM_PAGE_SIZE),
    [filteredItemRows, itemPage]
  );

  function resetFilters() {
    setSearch("");
    setBusinessUnitFilter("");
    setCategoryFilter("");
    setItemFilter("");
    setDateFilter("");
    setPage(1);
  }

  async function handleView(id) {
    setViewOpen(true);
    await dispatch(fetchOpeningStockById(id));
  }

  function closeView() {
    setViewOpen(false);
    dispatch(clearSelectedOpeningStock());
  }

  async function handleDelete(id) {
    if (!canDelete) return;
    const confirmed = await confirmAction({
      title: "Delete opening stock entry",
      message:
        "This opening stock entry will be permanently removed. Note: the stock values it set will NOT be reverted automatically. This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      type: "danger",
    });
    if (!confirmed) return;

    const result = await dispatch(deleteOpeningStock(id));
    if (deleteOpeningStock.fulfilled.match(result)) {
      toast.success("Opening stock entry deleted successfully.");
      loadEntries();
    }
  }

  async function handleCreate(payload) {
    const result = await dispatch(createOpeningStock(payload));
    if (createOpeningStock.fulfilled.match(result)) {
      toast.success("Opening stock saved successfully.");
      loadEntries();
      return true;
    }
    return false;
  }

  const totalEntries = meta.total;
  const totalItemsAcross = entries.reduce((sum, e) => sum + (Number(e.total_items) || 0), 0);
  const totalQuantityAcross = entries.reduce((sum, e) => sum + (Number(e.total_quantity) || 0), 0);
  const totalInventoryValue = entries.reduce((sum, e) => sum + (Number(e.total_cost_value) || 0), 0);
  const businessUnitsCovered = useMemo(
    () => new Set(entries.map((e) => e.business_unit_id).filter(Boolean)).size,
    [entries]
  );

  if (!canRead) {
    return (
      <div className="min-h-screen w-full bg-slate-50 text-slate-900">
        <main className="mx-auto w-full max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
            You don't have permission to view Opening Stock.
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900">
      <main className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Opening Stock Overview</h1>
            <p className="text-sm text-slate-400">
              Starting stock quantities and value, broken down by branch and item.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadEntries}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:opacity-60"
            >
              <MdRefresh className="text-base" /> Refresh
            </button>

            {canCreate && (
              <button
                onClick={() => setCreateOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-[#1ec2bc] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#18a29d]"
              >
                <MdAdd className="text-base" /> New Opening Stock
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            icon={MdInventory2}
            title="Stock Entries"
            value={totalEntries.toLocaleString()}
            caption={`${businessUnitsCovered.toLocaleString()} branch${businessUnitsCovered === 1 ? "" : "es"} covered`}
            loading={loading}
          />
          <StatCard
            icon={MdCategory}
            title="Total Items"
            value={totalItemsAcross.toLocaleString()}
            caption="unique items recorded"
            loading={loading}
          />
          <StatCard
            icon={MdBarChart}
            title="Total Quantity"
            value={totalQuantityAcross.toLocaleString()}
            caption="units across all items"
            loading={loading}
          />
          <StatCard
            icon={MdAttachMoney}
            title="Inventory Value"
            value={money(totalInventoryValue)}
            caption="total opening value"
            loading={loading}
          />
          <StatCard
            icon={MdStorefront}
            title="Branches"
            value={businessUnitsCovered.toLocaleString()}
            caption="with recorded stock"
            loading={loading}
          />
        </div>

        <PageCard
          title="Filter Items"
          subtitle="Refine opening stock items by branch, search, category, item, and date."
        >
          <div className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                <MdStorefront className="h-3.5 w-3.5 text-slate-400" /> Branch ({businessUnits.length})
              </label>
              <select
                value={businessUnitFilter}
                onChange={(e) => {
                  setBusinessUnitFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm text-slate-700 outline-none transition focus:border-[#1ec2bc] focus:bg-white focus:ring-2 focus:ring-[#1ec2bc]/20"
              >
                <option value="">All Branches</option>
                {businessUnits.map((bu) => (
                  <option key={bu.id} value={bu.id}>
                    {bu.business_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Search</label>
              <div className="relative">
                <MdSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search remarks..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition focus:border-[#1ec2bc] focus:bg-white focus:ring-2 focus:ring-[#1ec2bc]/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                <MdCategory className="h-3.5 w-3.5 text-slate-400" /> Category
              </label>
              <SearchableSelect
                label=""
                value={categoryFilter}
                onChange={(value) => {
                  setCategoryFilter(value);
                  setPage(1);
                }}
                options={categories.map((c) => ({ value: c.id, label: c.category_name }))}
                placeholder="All Categories"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                <MdInventory2 className="h-3.5 w-3.5 text-slate-400" /> Item
              </label>
              <SearchableSelect
                label=""
                value={itemFilter}
                onChange={(value) => {
                  setItemFilter(value);
                  setPage(1);
                }}
                options={catalogItems
                  .filter((i) => !categoryFilter || String(i.item_category_id) === String(categoryFilter))
                  .map((i) => ({ value: i.id, label: i.item_name }))}
                placeholder="All Items"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Stock Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm text-slate-700 outline-none transition focus:border-[#1ec2bc] focus:bg-white focus:ring-2 focus:ring-[#1ec2bc]/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/40 px-5 py-3">
            <p className="text-xs text-slate-500">
              Showing <span className="font-semibold text-slate-800">{filteredItemRows.length}</span> item
              {filteredItemRows.length === 1 ? "" : "s"} across{" "}
              <span className="font-semibold text-slate-800">{entries.length}</span> entries
            </p>
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-[#1ec2bc] hover:bg-[#1ec2bc]/5 hover:text-[#149490]"
            >
              <MdRefresh className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </PageCard>

        <PageCard title="Opening Stock Items" subtitle="Flattened item-wise view for all visible opening stock entries.">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-400">
                  <th className="py-3 pl-5 pr-4 font-medium">Item</th>
                  <th className="py-3 pr-4 font-medium">Category</th>
                  <th className="py-3 pr-4 font-medium">Barcode</th>
                  <th className="py-3 pr-4 font-medium">Branch</th>
                  <th className="py-3 pr-4 font-medium">Stock Date</th>
                  <th className="py-3 pr-4 text-right font-medium">Opening Qty</th>
                  <th className="py-3 pr-4 text-right font-medium">Current Stock</th>
                  {(canView || canDelete) && <th className="py-3 pr-5 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading || itemRowsLoading ? (
                  Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} columns={8} />)
                ) : filteredItemRows.length === 0 ? (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState
                        message="No opening stock items found."
                        actionLabel={canCreate ? "New Opening Stock" : undefined}
                        onAction={() => setCreateOpen(true)}
                      />
                    </td>
                  </tr>
                ) : (
                  pagedItemRows.map((row) => (
                    <tr key={row.rowKey} className="hover:bg-slate-50/60">
                      <td className="py-3.5 pl-5 pr-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1ec2bc]/10 text-[#149490]">
                            <MdInventory2 className="h-4 w-4" />
                          </span>
                          <span className="font-semibold text-slate-800">{row.item_name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">
                        {categoryNameById.get(row.item_category_id) || "-"}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MdQrCode2 className="h-3.5 w-3.5 text-slate-400" />
                          {row.label_barcode || "-"}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="inline-flex items-center rounded-full bg-[#1ec2bc]/10 px-2.5 py-1 text-[11px] font-semibold text-[#149490]">
                          {row.business_unit_name || "-"}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap text-slate-500">{fmtDate(row.stock_date)}</td>
                      <td className="py-3.5 pr-4 text-right font-semibold text-slate-700">{row.qty}</td>
                      <td className="py-3.5 pr-4 text-right font-semibold text-slate-700">
                        {row.current_global_stock ?? "-"}
                      </td>
                      {(canView || canDelete) && (
                        <td className="py-3.5 pr-5">
                          <div className="flex justify-end gap-2">
                            {canView && (
                              <button
                                onClick={() => handleView(row.entryId)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-[#1ec2bc] hover:bg-[#1ec2bc]/5 hover:text-[#149490]"
                                title="View entry"
                              >
                                <MdVisibility className="h-4 w-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDelete(row.entryId)}
                                disabled={deletingId === row.entryId}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                                title="Delete entry"
                              >
                                <MdDeleteOutline className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredItemRows.length > 0 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
              <p className="text-xs text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-800">
                  {(itemPage - 1) * ITEM_PAGE_SIZE + 1}
                  {"–"}
                  {Math.min(itemPage * ITEM_PAGE_SIZE, filteredItemRows.length)}
                </span>{" "}
                of <span className="font-semibold text-slate-800">{filteredItemRows.length}</span> items
                {" · "}Page <span className="font-semibold text-slate-800">{itemPage}</span> of{" "}
                <span className="font-semibold text-slate-800">{itemTotalPages}</span>
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setItemPage((p) => Math.max(1, p - 1))}
                  disabled={itemPage <= 1}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setItemPage((p) => Math.min(itemTotalPages, p + 1))}
                  disabled={itemPage >= itemTotalPages}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </PageCard>
      </main>

      <CreateOpeningStockModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        saving={saving}
        businessUnits={businessUnits}
        items={catalogItems}
        units={units}
      />

      <ViewOpeningStockDrawer open={viewOpen} onClose={closeView} entry={selected} loading={selectedLoading} />
    </div>
  );
}