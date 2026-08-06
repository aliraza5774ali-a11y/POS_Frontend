import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Card,
  Field,
  PageShell,
  SectionHeader,
  StatusAlert,
} from "../../components/layout/PageShell.jsx";
import { MdRefresh, MdPrint } from "react-icons/md";
import { toast } from "react-toastify";
import {
  fetchExpenseReport,
  setExpenseReportFilters,
  selectExpenseReportRows,
  selectExpenseReportSummary,
  selectExpenseReportStatus,
  selectExpenseReportError,
  selectExpenseReportFilters,
} from "../../features/expenseReport/expenseReportSlice";
import usePermissions from "../../hooks/usePermissions";

const sectionStyles = {
  emerald: { accent: "bg-teal-500", header: "border-teal-100 bg-teal-50/80" },
  blue: { accent: "bg-teal-500", header: "border-teal-100 bg-teal-50/80" },
  indigo: { accent: "bg-teal-500", header: "border-teal-100 bg-teal-50/80" },
};

function SectionCard({ color, title, children }) {
  const style = sectionStyles[color] ?? sectionStyles.emerald;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-2 shadow-sm transition-colors">
      <div
        className={`mb-2 flex items-center gap-2 rounded-md border px-2 py-1 ${style.header} dark:bg-teal-600 dark:border-teal-500/50 transition-colors`}
      >
        <span className={`h-3 w-1 rounded-full ${style.accent} dark:bg-white`} />
        <h3 className="text-[12px] font-bold text-slate-800 dark:text-white uppercase tracking-tight">
          {title}
        </h3>
      </div>
      <div className="p-1">{children}</div>
    </div>
  );
}

function SelectField({ label, required = false, value, onChange, options, placeholder }) {
  return (
    <Field label={label} required={required}>
      <div className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-full appearance-none rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 pr-8 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400">
          <ChevronDownIcon className="h-4 w-4" />
        </div>
      </div>
    </Field>
  );
}

function ChevronDownIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function ChartIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
      />
    </svg>
  );
}

function money(value) {
  const n = Number(value) || 0;
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const PAYMENT_METHOD_LABELS = {
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  cheque: "Cheque",
  card: "Card",
};

export default function ExpenseReport() {
  const dispatch = useDispatch();

  const rows = useSelector(selectExpenseReportRows);
  const summary = useSelector(selectExpenseReportSummary);
  const status = useSelector(selectExpenseReportStatus);
  const error = useSelector(selectExpenseReportError);
  const filters = useSelector(selectExpenseReportFilters);

  const { can } = usePermissions();
  const canRead = can("ACCESS.EXPENSE_REPORT.READ");
  const canPrint = can("ACCESS.EXPENSE_REPORT.PRINT");

  const loading = status === "loading";

  useEffect(() => {
    if (canRead) dispatch(fetchExpenseReport(filters));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.from, filters.to, filters.businessUnitId, filters.headId, filters.paymentMethod, canRead]);

  function updateFilter(key, value) {
    dispatch(setExpenseReportFilters({ [key]: value }));
  }

  function handleRefresh() {
    if (!canRead) return;
    dispatch(fetchExpenseReport(filters));
  }

  function handlePrint() {
    if (!canPrint) {
      toast.error("You don't have permission to print the expense report.");
      return;
    }
    window.print();
  }

  if (!canRead) {
    return (
      <PageShell
        title="Expense Report"
        description="View recorded expense vouchers and their breakdown by head and business unit."
        accent="from-teal-600 via-emerald-600 to-cyan-700"
      >
        <Card className="mx-auto max-w-lg p-8 text-center">
          <h2 className="text-lg font-bold text-slate-800">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-500">
            You don't have permission to view the Expense Report. Contact your
            administrator if you believe this is a mistake.
          </p>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Expense Report"
      description="View recorded expense vouchers and their breakdown by head and business unit."
      accent="from-teal-600 via-emerald-600 to-cyan-700"
    >
      <Card className="mx-auto max-w-6xl border-l-[6px] border-l-teal-500 p-3.5">
        <SectionHeader
          title="Expense Report"
          description="Filter vouchers by date range and payment method."
          icon={<ChartIcon className="h-6 w-6" />}
          action={
            <div className="flex gap-2">
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <MdRefresh className="inline mr-1" /> {loading ? "Refreshing..." : "Refresh"}
              </button>
              {canPrint && (
                <button
                  onClick={handlePrint}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <MdPrint className="inline mr-1" /> Print
                </button>
              )}
            </div>
          }
        />

        <StatusAlert type="error" message={error} />

        <div className="space-y-4">
          <SectionCard color="blue" title="Filters">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="From Date">
                <input
                  type="date"
                  value={filters.from}
                  onChange={(e) => updateFilter("from", e.target.value)}
                  className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                />
              </Field>
              <Field label="To Date">
                <input
                  type="date"
                  value={filters.to}
                  onChange={(e) => updateFilter("to", e.target.value)}
                  className="h-8 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 text-[12px] outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-colors"
                />
              </Field>
              <SelectField
                label="Payment Method"
                value={filters.paymentMethod}
                onChange={(v) => updateFilter("paymentMethod", v)}
                placeholder="All Methods"
                options={Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() =>
                    dispatch(
                      setExpenseReportFilters({
                        from: "",
                        to: "",
                        businessUnitId: "",
                        headId: "",
                        paymentMethod: "",
                      })
                    )
                  }
                  className="h-8 w-full rounded-md border border-slate-200 dark:border-slate-700 text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </SectionCard>

          {/* Summary Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-br from-rose-50 to-pink-50 dark:from-slate-900/90 dark:to-slate-900/90 p-4 shadow-sm shadow-rose-100/50 dark:shadow-none transition-colors">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Total Expenses
              </p>
              <p className="mt-1 flex items-baseline gap-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                <span className="text-xs font-semibold text-slate-500 dark:text-rose-500/60">PKR</span>
                {money(summary?.total_expenses)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-slate-900/90 dark:to-slate-900/90 p-4 shadow-sm shadow-teal-100/50 dark:shadow-none transition-colors">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">Cash</p>
              <p className="mt-1 flex items-baseline gap-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                <span className="text-xs font-semibold opacity-70">PKR</span>
                {money(summary?.total_cash)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-br from-blue-50 to-sky-50 dark:from-slate-900/90 dark:to-slate-900/90 p-4 shadow-sm shadow-blue-100/50 dark:shadow-none transition-colors">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Bank Transfer
              </p>
              <p className="mt-1 flex items-baseline gap-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                <span className="text-xs font-semibold opacity-70">PKR</span>
                {money(summary?.total_bank)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-br from-amber-50 to-yellow-50 dark:from-slate-900/90 dark:to-slate-900/90 p-4 shadow-sm shadow-amber-100/50 dark:shadow-none transition-colors">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Cheque</p>
              <p className="mt-1 flex items-baseline gap-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                <span className="text-xs font-semibold opacity-70">PKR</span>
                {money(summary?.total_cheque)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-gradient-to-br from-purple-50 to-fuchsia-50 dark:from-slate-900/90 dark:to-slate-900/90 p-4 shadow-sm shadow-purple-100/50 dark:shadow-none transition-colors">
              <p className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Card</p>
              <p className="mt-1 flex items-baseline gap-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                <span className="text-xs font-semibold opacity-70">PKR</span>
                {money(summary?.total_card)}
              </p>
            </div>
          </div>

          {/* Breakdown tables */}
          <div className="grid gap-3 md:grid-cols-2">
            <SectionCard color="emerald" title="By Expense Head">
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-2.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                        Head
                      </th>
                      <th className="px-4 py-2.5 text-right font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                        Total (PKR)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                    {(summary?.by_head || []).length === 0 ? (
                      <tr>
                        <td colSpan="2" className="py-6 text-center text-slate-400 dark:text-slate-500">
                          No data.
                        </td>
                      </tr>
                    ) : (
                      summary.by_head.map((h) => (
                        <tr key={h.head_id}>
                          <td className="px-4 py-2 font-medium text-slate-800 dark:text-slate-200">{h.head}</td>
                          <td className="px-4 py-2 text-right font-bold text-rose-600 dark:text-rose-400">
                            {money(h.total)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </SectionCard>

            <SectionCard color="emerald" title="By Business Unit">
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-2.5 font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                        Business Unit
                      </th>
                      <th className="px-4 py-2.5 text-right font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                        Total (PKR)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
                    {(summary?.by_business_unit || []).length === 0 ? (
                      <tr>
                        <td colSpan="2" className="py-6 text-center text-slate-400 dark:text-slate-500">
                          No data.
                        </td>
                      </tr>
                    ) : (
                      summary.by_business_unit.map((b) => (
                        <tr key={b.business_unit_id}>
                          <td className="px-4 py-2 font-medium text-slate-800 dark:text-slate-200">
                            {b.business_name}
                          </td>
                          <td className="px-4 py-2 text-right font-bold text-rose-600 dark:text-rose-400">
                            {money(b.total)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          </div>

          {/* Voucher Rows */}
          <SectionCard color="blue" title={`Vouchers (${summary?.voucher_count ?? rows.length})`}>
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                      Voucher #
                    </th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                      Date
                    </th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                      Head
                    </th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                      Business Unit
                    </th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                      Payment
                    </th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                      Paid To
                    </th>
                    <th className="px-4 py-3 text-right font-bold uppercase tracking-wider text-[10px] text-slate-700 dark:text-teal-400">
                      Amount (PKR)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900 transition-colors">
                  {loading && rows.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400 dark:text-slate-500">
                        Loading data...
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400 dark:text-slate-500">
                        No vouchers found for this period.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => (
                      <tr
                        key={row.voucher_number}
                        className="transition hover:bg-slate-50/50 dark:hover:bg-teal-900/10"
                      >
                        <td className="px-4 py-2.5 font-mono text-[12px] font-bold text-slate-700 dark:text-slate-300">
                          {row.voucher_number}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {new Date(row.voucher_date).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                          {row.expense_head}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{row.business_unit}</td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {PAYMENT_METHOD_LABELS[row.payment_method] || row.payment_method}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{row.paid_to || "-"}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-rose-600 dark:text-rose-400">
                          {money(row.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {rows.length > 0 && (
                  <tfoot className="bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-slate-100 transition-colors">
                    <tr>
                      <td colSpan="6" className="px-4 py-3 text-right">
                        Total
                      </td>
                      <td className="px-4 py-3 text-right text-rose-700 dark:text-rose-400">
                        {money(summary?.total_expenses)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </SectionCard>
        </div>
      </Card>
    </PageShell>
  );
}