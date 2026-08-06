import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdPeople, MdRefresh, MdSearch, MdChevronRight } from "react-icons/md";
import { Card, PageShell, SectionHeader, TableState } from "../../components/layout/PageShell.jsx";
import { useDispatch, useSelector } from "react-redux";
import { fetchCustomers } from "../../features/customer/customerSlice.js";
import { fetchSales } from "../../features/sale/saleSlice.js";
import { fetchBookings } from "../../features/booking/bookingSlice.js";

export default function CustomerAccountList() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { items: customers, loading } = useSelector((state) => state.customers);
  const { items: invoices } = useSelector((state) => state.sales);
  const { items: bookings } = useSelector((state) => state.bookings);

  useEffect(() => {
    dispatch(fetchCustomers());
    dispatch(fetchSales());
    dispatch(fetchBookings());
  }, [dispatch]);

  const [search, setSearch] = useState("");

  const customerRows = useMemo(() => {
    const dueMap = new Map();

    for (const inv of invoices) {
      const due = parseFloat(inv.to_be_paid || 0);
      const id = inv.customer_id;
      if (!dueMap.has(id)) dueMap.set(id, { totalDue: 0, openCount: 0 });
      const entry = dueMap.get(id);
      entry.totalDue += due;
      if (due > 0) entry.openCount += 1;
    }

    for (const bk of bookings) {
      const due = parseFloat(bk.to_be_paid || 0);
      const id = bk.customer_id;
      if (!dueMap.has(id)) dueMap.set(id, { totalDue: 0, openCount: 0 });
      const entry = dueMap.get(id);
      entry.totalDue += due;
      if (due > 0) entry.openCount += 1;
    }

    return customers.map((c) => {
      const stats = dueMap.get(c.id) || { totalDue: 0, openCount: 0 };
      const prevBal = parseFloat(c.previous_balance || 0);
      return {
        ...c,
        outstanding: stats.totalDue + prevBal,
        openItems: stats.openCount,
      };
    });
  }, [customers, invoices, bookings]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return customerRows;
    return customerRows.filter(
      (c) =>
        String(c.customer_name || "").toLowerCase().includes(q) ||
        String(c.mobile_number || "").includes(q) ||
        String(c.address || "").toLowerCase().includes(q) ||
        String(c.nearby || "").toLowerCase().includes(q)
    );
  }, [customerRows, search]);

  return (
    <PageShell>
      <div className="mx-auto max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Customer Accounts</h1>
          <p className="text-sm text-slate-400">Browse all customers and open their account details.</p>
        </div>

        <Card className="border-l-[6px] border-l-[#1ec2bc] p-5">
          <SectionHeader
            title="Customer Accounts"
            description="Browse all customers and open their account details."
            icon={<MdPeople className="h-5 w-5 text-[#149490]" />}
            action={
              <div className="flex items-center gap-3">
                <div className="relative">
                  <MdSearch className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search customer, mobile, or address..."
                    className="h-9 w-64 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:bg-white focus:ring-2 focus:ring-[#1ec2bc]/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    dispatch(fetchCustomers());
                    dispatch(fetchSales());
                    dispatch(fetchBookings());
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#149490]"
                >
                  <MdRefresh className="mr-1 inline" /> Refresh
                </button>
              </div>
            }
          />
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto max-h-[560px]">
            <table className="min-w-full divide-y divide-slate-100 text-left">
              <thead className="sticky top-0 bg-slate-50/80">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3">#</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Mobile</th>
                  <th className="px-6 py-3">Payment Method</th>
                  <th className="px-6 py-3 text-right">Outstanding</th>
                  <th className="w-10 px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="6">
                      <TableState message="Loading customers..." />
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <TableState message="No customers found." />
                    </td>
                  </tr>
                ) : (
                  filtered.map((c, idx) => (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/finance/customer-account/${c.id}`)}
                      className="group cursor-pointer transition-colors hover:bg-[#1ec2bc]/5"
                    >
                      <td className="px-6 py-3.5 font-mono text-[11px] text-slate-400">{idx + 1}</td>
                      <td className="px-6 py-3.5">
                        <p className="text-[13px] font-semibold text-slate-800">{c.customer_name}</p>
                        {c.address && <p className="max-w-xs truncate text-[11px] text-slate-400">{c.address}</p>}
                      </td>
                      <td className="px-6 py-3.5 text-[12px] text-slate-500">{c.mobile_number || "—"}</td>
                      <td className="px-6 py-3.5 text-[12px] text-slate-600">{c.payment_method || "—"}</td>
                      <td className="px-6 py-3.5 text-right">
                        <p className={`font-mono text-[13px] font-bold ${c.outstanding > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                          PKR {c.outstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                        {c.openItems > 0 && (
                          <p className="text-[10px] font-semibold text-amber-600">
                            {c.openItems} open item{c.openItems !== 1 ? "s" : ""}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-300 transition-colors group-hover:text-[#149490]">
                        <MdChevronRight className="h-5 w-5" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}