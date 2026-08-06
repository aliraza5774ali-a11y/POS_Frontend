import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Card,
  PageShell,
  SectionHeader,
  TableState,
} from "../../components/layout/PageShell.jsx";
import { toast } from "react-toastify";
import {
  MdRefresh,
  MdDateRange,
  MdSearch,
  MdAccountBalance,
  MdPrint,
} from "react-icons/md";
import { fetchDaybook, clearDaybookError } from "../../features/daybook/daybookSlice";
import usePermissions from "../../hooks/usePermissions";

function CalendarIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}

// Backend `module` values → badge style + short label
const MODULE_STYLES = {
  Sale: { label: "SALE", cls: "bg-teal-100 text-teal-700" },
  Purchase: { label: "PURCHASE", cls: "bg-blue-100 text-blue-700" },
  "Customer Payment": { label: "RECEIPT", cls: "bg-emerald-100 text-emerald-700" },
  "Supplier Payment": { label: "PAYMENT", cls: "bg-rose-100 text-rose-700" },
  "Sales Return": { label: "RETURN", cls: "bg-amber-100 text-amber-700" },
  "Purchase Return": { label: "RETURN", cls: "bg-amber-100 text-amber-700" },
  "Booking Payment": { label: "BOOKING", cls: "bg-purple-100 text-purple-700" },
};

function TypeBadge({ moduleName }) {
  const style = MODULE_STYLES[moduleName] || { label: moduleName?.toUpperCase() || "—", cls: "bg-slate-100 text-slate-600" };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide ${style.cls}`}>
      {style.label}
    </span>
  );
}

function fmtTime(val) {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

export default function Daybook() {
  const dispatch = useDispatch();
  const { entries, totalCashIn, totalCashOut, loading, error } = useSelector((state) => state.daybook);

  const { can } = usePermissions();
  const canRead = can("ACCESS.DAY_BOOK.READ");
  const canUpdate = can("ACCESS.DAY_BOOK.UPDATE");
  const canPrint = can("ACCESS.DAY_BOOK.PRINT");

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [search, setSearch] = useState("");

  const [showObModal, setShowObModal] = useState(false);
  const [obInput, setObInput] = useState("");
  const [openingBalanceOverride, setOpeningBalanceOverride] = useState(null);
  const openingBalance = openingBalanceOverride ?? 0;

  useEffect(() => {
    if (canRead) dispatch(fetchDaybook({ from: selectedDate, to: selectedDate }));
  }, [dispatch, selectedDate, canRead]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearDaybookError());
    }
  }, [error, dispatch]);

  function handleSetOpeningBalance(e) {
    e.preventDefault();
    if (!canUpdate) {
      toast.error("You don't have permission to set the opening balance.");
      return;
    }
    const amount = parseFloat(obInput);
    if (isNaN(amount)) {
      toast.error("Please enter a valid amount.");
      return;
    }
    if (amount < 0) {
      toast.error("Opening balance cannot be negative.");
      return;
    }
    setOpeningBalanceOverride(amount);
    toast.success("Opening balance updated successfully.");
    setShowObModal(false);
    setObInput("");
  }

  function handleRefresh() {
    if (!canRead) return;
    dispatch(fetchDaybook({ from: selectedDate, to: selectedDate }));
  }

  function handlePrint() {
    if (!canPrint) {
      toast.error("You don't have permission to print the daybook.");
      return;
    }
    window.print();
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return entries;
    return entries.filter(
      (t) =>
        t.description?.toLowerCase().includes(q) ||
        String(t.reference)?.toLowerCase().includes(q) ||
        t.module?.toLowerCase().includes(q)
    );
  }, [entries, search]);

  const summary = useMemo(() => {
    const netFlow = totalCashIn - totalCashOut;
    return { cashIn: totalCashIn, cashOut: totalCashOut, netFlow, closing: openingBalance + netFlow };
  }, [totalCashIn, totalCashOut, openingBalance]);

  if (!canRead) {
    return (
      <PageShell title="Daybook" description="Chronological daily financial log." accent="from-teal-600 via-emerald-600 to-cyan-700">
        <Card className="mx-auto max-w-lg p-8 text-center">
          <h2 className="text-lg font-bold text-slate-800">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-500">
            You don't have permission to view the Daybook. Contact your administrator
            if you believe this is a mistake.
          </p>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell title="Daybook" description="Chronological daily financial log." accent="from-teal-600 via-emerald-600 to-cyan-700">
      <div className="space-y-4 max-w-6xl mx-auto">
        <Card className="border-l-[6px] border-l-teal-500 p-4">
          <SectionHeader
            title="Daybook"
            description="All cash inflows and outflows for the selected date."
            icon={<CalendarIcon className="h-5 w-5" />}
          />
          <div className="mt-4 flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setOpeningBalanceOverride(null);
                }}
                className="h-9 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
              />
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
              >
                <MdRefresh className="inline mr-1" /> Refresh
              </button>
              {canUpdate && (
                <button
                  onClick={() => {
                    setObInput(String(openingBalance));
                    setShowObModal(true);
                  }}
                  className="h-9 px-4 border border-teal-200 bg-teal-50 text-teal-700 rounded-lg text-sm font-bold hover:bg-teal-100 transition"
                >
                  Set Opening Balance
                </button>
              )}
              {canPrint && (
                <button
                  onClick={handlePrint}
                  className="h-9 px-4 border border-slate-200 bg-white text-slate-600 rounded-lg text-sm font-bold hover:bg-slate-50 transition"
                >
                  <MdPrint className="inline mr-1" /> Print
                </button>
              )}
            </div>
            <div className="text-sm text-slate-500 flex items-center gap-2">
              <MdDateRange className="h-4 w-4" />
              <span>
                {new Date(selectedDate).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </span>
            </div>
          </div>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Opening Balance", value: openingBalance, color: "bg-slate-50", text: "text-slate-700" },
            { label: "Cash In", value: summary.cashIn, color: "bg-teal-50/50", text: "text-teal-700" },
            { label: "Cash Out", value: summary.cashOut, color: "bg-rose-50/50", text: "text-rose-700" },
            {
              label: "Net Flow",
              value: summary.netFlow,
              color: summary.netFlow >= 0 ? "bg-emerald-50" : "bg-rose-50",
              text: summary.netFlow >= 0 ? "text-emerald-700" : "text-rose-700",
            },
          ].map(({ label, value, color, text }) => (
            <Card key={label} className={`p-3 ${color} transition-all hover:shadow-md`}>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">{label}</span>
              <p className={`text-[16px] font-bold mt-0.5 font-mono ${text}`}>
                {value >= 0 ? "" : "−"}PKR {Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </Card>
          ))}
        </div>

        <Card className="p-3 bg-gradient-to-r from-teal-600 to-emerald-600">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-white/80 uppercase tracking-widest">
              Closing Balance / Drawer Cash
            </span>
            <span className="text-xl font-black text-white font-mono">
              PKR {summary.closing.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <SectionHeader
            title={`Transactions — ${selectedDate}`}
            description={`${filtered.length} record${filtered.length !== 1 ? "s" : ""}`}
            icon={<CalendarIcon className="h-5 w-5" />}
            action={
              <div className="p-4">
                <div className="relative">
                  <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-3.5 w-3.5 pointer-events-none z-10" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search reference, description or type..."
                    className="h-8 w-64 pl-8 pr-3 rounded-lg border border-slate-200 bg-slate-50 text-[12px] outline-none focus:border-teal-400 focus:bg-white transition"
                    style={{ paddingLeft: "2rem" }}
                  />
                </div>
              </div>
            }
          />

          <div className="overflow-x-auto max-h-[480px] custom-scrollbar">
            <table className="min-w-full divide-y divide-slate-100 text-left">
              <thead className="bg-slate-50/80 sticky top-0 z-10">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Cash In</th>
                  <th className="px-4 py-3 text-right">Cash Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="6">
                      <TableState message="Loading daybook..." />
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <TableState message={search ? "No matching records found." : "No transactions for this date."} />
                    </td>
                  </tr>
                ) : (
                  filtered.map((txn) => (
                    <tr key={`${txn.module}-${txn.id}`} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-2.5 text-[11px] font-mono text-slate-400 whitespace-nowrap">
                        {fmtTime(txn.date)}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-[11px] text-slate-700 font-mono">
                        {txn.reference || "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <TypeBadge moduleName={txn.module} />
                      </td>
                      <td className="px-4 py-2.5 text-[12px] text-slate-600 max-w-[250px] truncate" title={txn.description}>
                        {txn.description || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold font-mono text-[12px] text-teal-700">
                        {txn.cash_in > 0
                          ? `PKR ${txn.cash_in.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold font-mono text-[12px] text-rose-600">
                        {txn.cash_out > 0
                          ? `PKR ${txn.cash_out.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {filtered.length > 0 && (
                <tfoot className="bg-slate-50 border-t-2 border-slate-200 sticky bottom-0">
                  <tr>
                    <td colSpan="4" className="px-4 py-3 text-[11px] font-bold uppercase text-slate-500 text-right">
                      Totals
                    </td>
                    <td className="px-4 py-3 text-right font-black text-teal-700 font-mono text-[13px]">
                      PKR {summary.cashIn.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right font-black text-rose-600 font-mono text-[13px]">
                      PKR {summary.cashOut.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </Card>
      </div>

      {showObModal && canUpdate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setShowObModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-[15px] font-bold text-slate-800 mb-1">Set Opening Balance</h3>
            <p className="text-[12px] text-slate-500 mb-4">Cash in drawer at the start of {selectedDate}</p>
            <form onSubmit={handleSetOpeningBalance} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1">Amount (PKR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={obInput}
                  onChange={(e) => setObInput(e.target.value)}
                  placeholder="0.00"
                  className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-black outline-none focus:border-teal-400 focus:bg-white transition"
                  autoFocus
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => { setShowObModal(false); setObInput(""); }} className="flex-1 rounded-xl border border-slate-200 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
                  Cancel
                </button>
                <button type="submit" className="flex-1 rounded-xl bg-teal-600 py-2 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50 transition">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
}