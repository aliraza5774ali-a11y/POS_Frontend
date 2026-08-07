import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  BarChart,
  LineChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  MdPeople,
  MdInventory,
  MdBadge,
  MdMonetizationOn,
  MdCalendarToday,
  MdOpenInNew,
  MdArrowUpward,
  MdArrowDownward,
} from "react-icons/md";
import { fetchDashboard, clearDashboardError } from "../features/dashboard/dashboardSlice";
import SearchableSelect from "../components/ui/SearchableSelect";

const formatCurrency = (v) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    minimumFractionDigits: 0,
  }).format(v ?? 0);

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-PK", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

// trendKey points at an optional `${key}Trend` percentage field on `stats`
// (e.g. stats.totalSalesTrend). Falls back to no indicator if absent.
const STAT_META = [
  { key: "totalCustomers", trendKey: "totalCustomersTrend", label: "Customers", icon: MdPeople, isCurrency: false },
  { key: "totalProducts", trendKey: "totalProductsTrend", label: "Products", icon: MdInventory, isCurrency: false },
  { key: "totalStaff", trendKey: "totalStaffTrend", label: "Staff", icon: MdBadge, isCurrency: false },
  { key: "totalSales", trendKey: "totalSalesTrend", label: "Total Sales", icon: MdMonetizationOn, isCurrency: true },
  { key: "totalBookings", trendKey: "totalBookingsTrend", label: "Bookings", icon: MdCalendarToday, isCurrency: false },
];

const statusStyles = {
  Completed: "bg-emerald-50 text-emerald-600",
  Pending: "bg-amber-50 text-amber-600",
  Rejected: "bg-rose-50 text-rose-600",
};

const PERIOD_OPTIONS = [
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_year", label: "This Year" },
  { value: "last_year", label: "Last Year" },
  { value: "all_time", label: "All Time" },
];

// ---- Design system pieces (compact spacing, same visual language) ----

function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-100 bg-white p-3.5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-start justify-between gap-3">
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

function TrendBadge({ value }) {
  if (value == null || Number.isNaN(Number(value))) return null;
  const num = Number(value);
  const isUp = num >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
        isUp ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
      }`}
    >
      {isUp ? <MdArrowUpward className="text-[10px]" /> : <MdArrowDownward className="text-[10px]" />}
      {Math.abs(num).toFixed(1)}%
    </span>
  );
}

function StatCard({ label, value, icon: Icon, isCurrency, trend }) {
  return (
    <div className="group rounded-xl border border-slate-100 bg-white p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-md hover:shadow-slate-200/60">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition-colors group-hover:bg-teal-50 group-hover:text-teal-500">
          <Icon className="text-sm" />
        </div>
        <TrendBadge value={trend} />
      </div>
      <p className="text-sm text-slate-500">{label}</p>
      <div className="mt-0.5">
        <span className="text-xl font-semibold text-slate-800">
          {isCurrency ? formatCurrency(value) : (value ?? 0).toLocaleString()}
        </span>
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-100 bg-white px-3 py-2.5 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-slate-700">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-medium">
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
}

function RecordsTable({ title, subtitle, columns, rows }) {
  return (
    <Card
      title={title}
      subtitle={subtitle}
      action={
        <button className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
          View All <MdOpenInNew className="text-xs" />
        </button>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
              {columns.map((c) => (
                <th key={c.key} className={`pb-2.5 font-medium ${c.align === "right" ? "text-right" : ""}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-6 text-center text-xs text-slate-400">
                  No records yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.key} className="text-slate-600">
                  {columns.map((c) => (
                    <td key={c.key} className={`py-2.5 ${c.align === "right" ? "text-right" : ""}`}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
function ChartViewToggle({ value, onChange }) {
  const options = [
    { value: "bar", label: "Bar View" },
    { value: "line", label: "Line View" },
  ];
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
            value === opt.value
              ? "bg-white text-teal-600 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
function PeriodFilter({ value, onChange, className = "" }) {
  return (
    <div className={`w-full sm:w-40 ${className}`}>
      <SearchableSelect
        label=""
        value={value}
        onChange={onChange}
        options={PERIOD_OPTIONS}
        placeholder="This Month"
      />
    </div>
  );
}

export default function Dashboard() {
  const dispatch = useDispatch();
  const {
    stats,
    salesChartData,
    orderStatus,
    recentBookings,
    recentSales,
    loading,
    error,
  } = useSelector((state) => state.dashboard);

  // Global filter applied to every dashboard section. Section-level
  // overrides (kpiPeriod / chartPeriod / etc.) fall back to this.
  const [period, setPeriod] = useState("this_month");
  // const [kpiPeriod, setKpiPeriod] = useState(null);
  // const [chartPeriod, setChartPeriod] = useState(null);
  // const [bookingsPeriod, setBookingsPeriod] = useState(null);
  // const [salesTablePeriod, setSalesTablePeriod] = useState(null);
  const [chartView, setChartView] = useState("bar"); // "bar" | "line"

  // const effectivePeriod = {
  //   kpi: kpiPeriod ?? period,
  //   chart: chartPeriod ?? period,
  //   bookings: bookingsPeriod ?? period,
  //   salesTable: salesTablePeriod ?? period,
  // };

  // ASSUMPTION: fetchDashboard accepts a { period } param and the backend
  // filters stats/chart/tables by it. If your thunk signature differs,
  // adjust this call (and the slice) accordingly.
useEffect(() => {
  dispatch(fetchDashboard({ period }));
}, [dispatch, period]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearDashboardError());
    }
  }, [error, dispatch]);

  const pieData = useMemo(
    () =>
      [
        { name: "Pending", value: orderStatus.pending, color: "#F59E0B" },
        { name: "Completed", value: orderStatus.completed, color: "#10B981" },
        { name: "Rejected", value: orderStatus.rejected, color: "#F43F5E" },
      ].filter((d) => d.value > 0),
    [orderStatus],
  );

  const bookingColumns = [
    {
      key: "customer",
      label: "Customer",
      render: (b) => (
        <div>
          <p className="font-medium text-slate-700">{b.customer_name}</p>
          <p className="text-xs text-slate-400">{b.mobile_no}</p>
        </div>
      ),
    },
    { key: "date", label: "Date", render: (b) => formatDate(b.booking_date) },
    {
      key: "amount",
      label: "Amount",
      render: (b) => <span className="font-medium text-slate-700">{formatCurrency(b.payable)}</span>,
    },
    {
      key: "status",
      label: "Status",
      align: "right",
      render: (b) => (
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[b.booking_status] || "bg-slate-50 text-slate-500"}`}>
          {b.booking_status}
        </span>
      ),
    },
  ];

  const salesColumns = [
    {
      key: "invoice",
      label: "Invoice",
      render: (s) => (
        <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-indigo-600">
          {s.id}
        </span>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (s) => (
        <div>
          <p className="font-medium text-slate-700">{s.customer_name}</p>
          <p className="text-xs text-slate-400">{s.mobile}</p>
        </div>
      ),
    },
    {
      key: "amount",
      label: "Amount",
      render: (s) => <span className="font-medium text-slate-700">{formatCurrency(s.payable)}</span>,
    },
    {
      key: "status",
      label: "Status",
      align: "right",
      render: (s) => (
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[s.status] || "bg-slate-50 text-slate-500"}`}>
          {s.status}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900">
      <main className="mx-auto w-full max-w-screen-2xl space-y-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Dashboard</h1>
            <p className="text-sm text-slate-400">Overview of your business performance and key metrics</p>
          </div>
          {/* Global filter — drives every section unless a section overrides it below */}
          {/* <PeriodFilter value={period} onChange={setPeriod} /> */}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Key metrics</h3>
   <PeriodFilter value={period} onChange={setPeriod} className="w-36" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {STAT_META.map((s) => (
              <StatCard
                key={s.key}
                label={s.label}
                value={stats[s.key]}
                icon={s.icon}
                isCurrency={s.isCurrency}
                trend={stats[s.trendKey]}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card
  title="Sales Overview"
  subtitle="Sales vs Expenses"
  className="lg:col-span-2"
  action={
    <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-3">
      <ChartViewToggle value={chartView} onChange={setChartView} />
{/* <PeriodFilter value={period} onChange={setPeriod} className="w-36" /> */}
    </div>
  }
>
  <div className="h-64">
    <ResponsiveContainer width="100%" height="100%">
      {chartView === "bar" ? (
        <BarChart data={salesChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#F1F5F9" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: "#94A3B8" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(67, 56, 202, 0.06)" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="Sales" fill="#4338CA" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="Expenses" fill="#F43F5E" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      ) : (
        <LineChart data={salesChartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#F1F5F9" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: "#94A3B8" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(67, 56, 202, 0.06)" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line
            type="monotone"
            dataKey="Sales"
            name="Sales"
            stroke="#4338CA"
            strokeWidth={2}
            dot={{ r: 3, fill: "#4338CA" }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="Expenses"
            name="Expenses"
            stroke="#F43F5E"
            strokeWidth={2}
            dot={{ r: 3, fill: "#F43F5E" }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      )}
    </ResponsiveContainer>
  </div>
</Card>

          <Card
            title="Booking Distribution"
            subtitle="Status breakdown of advance orders"
            action={""}
          >
            <ResponsiveContainer width="100%" height={170}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={3}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid #F1F5F9", fontSize: 12 }}
                  formatter={(v, n) => [`${v} orders`, n]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { label: "Pending", count: orderStatus.pending, dot: "bg-amber-400", text: "text-amber-600", bg: "bg-amber-50" },
                { label: "Completed", count: orderStatus.completed, dot: "bg-emerald-400", text: "text-emerald-600", bg: "bg-emerald-50" },
                { label: "Rejected", count: orderStatus.rejected, dot: "bg-rose-400", text: "text-rose-600", bg: "bg-rose-50" },
              ].map((s) => (
                <div key={s.label} className={`${s.bg} rounded-lg p-2 text-center`}>
                  <div className="mb-1 flex items-center justify-center gap-1">
                    <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
                    <p className={`text-[10px] font-semibold ${s.text}`}>{s.label}</p>
                  </div>
                  <p className={`text-lg font-bold ${s.text}`}>{s.count}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-end">
            {/* <PeriodFilter value={period} onChange={setPeriod} className="w-36" /> */}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <RecordsTable
              title="Recent Bookings"
              subtitle="Latest customer bookings"
              columns={bookingColumns}
              rows={recentBookings.map((b) => ({ ...b, key: b.id }))}
            />
            <RecordsTable
              title="Recent Sales"
              subtitle="Latest sales invoices"
              columns={salesColumns}
              rows={recentSales.map((s) => ({ ...s, key: s.id }))}
            />
          </div>
        </div>
      </main>
    </div>
  );
}