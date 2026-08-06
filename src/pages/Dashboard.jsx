import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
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
} from "react-icons/md";
import { fetchDashboard, clearDashboardError } from "../features/dashboard/dashboardSlice";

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

const STAT_META = [
  { key: "totalCustomers", label: "Customers", icon: MdPeople, isCurrency: false },
  { key: "totalProducts", label: "Products", icon: MdInventory, isCurrency: false },
  { key: "totalStaff", label: "Staff", icon: MdBadge, isCurrency: false },
  { key: "totalSales", label: "Total Sales", icon: MdMonetizationOn, isCurrency: true },
  { key: "totalBookings", label: "Bookings", icon: MdCalendarToday, isCurrency: false },
];

const statusStyles = {
  Completed: "bg-emerald-50 text-emerald-600",
  Pending: "bg-amber-50 text-amber-600",
  Rejected: "bg-rose-50 text-rose-600",
};

// ---- Design system pieces (same visual language as the POS dashboard) ----

function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-slate-100 bg-white p-5 ${className}`}>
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

function StatCard({ label, value, icon: Icon, isCurrency }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4">
      <div className="mb-3 flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 text-slate-400">
        <Icon className="text-sm" />
      </div>
      <p className="text-sm text-slate-500">{label}</p>
      <div className="mt-1">
        <span className="text-2xl font-semibold text-slate-800">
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
            <tr className="text-xs uppercase tracking-wide text-slate-400">
              {columns.map((c) => (
                <th key={c.key} className={`pb-3 font-medium ${c.align === "right" ? "text-right" : ""}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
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
                    <td key={c.key} className={`py-3 ${c.align === "right" ? "text-right" : ""}`}>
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

  useEffect(() => {
    dispatch(fetchDashboard());
  }, [dispatch]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearDashboardError());
    }
  }, [error, dispatch]);

  const pieData = [
    { name: "Pending", value: orderStatus.pending, color: "#F59E0B" },
    { name: "Completed", value: orderStatus.completed, color: "#10B981" },
    { name: "Rejected", value: orderStatus.rejected, color: "#F43F5E" },
  ].filter((d) => d.value > 0);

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
      <main className="mx-auto w-full max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Dashboard</h1>
          <p className="text-sm text-slate-400">Overview of your business performance and key metrics</p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {STAT_META.map((s) => (
            <StatCard
              key={s.key}
              label={s.label}
              value={stats[s.key]}
              icon={s.icon}
              isCurrency={s.isCurrency}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card
            title="Sales Overview"
            subtitle="Sales vs Purchases — last 7 days"
            className="lg:col-span-2"
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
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
                  <Bar dataKey="Sales" fill="#4338CA" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Expenses" fill="#F43F5E" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Booking Distribution" subtitle="Status breakdown of advance orders">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={72}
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
                <div key={s.label} className={`${s.bg} rounded-xl p-2.5 text-center`}>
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
      </main>
    </div>
  );
}