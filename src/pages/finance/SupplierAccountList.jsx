import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdFactory, MdRefresh, MdSearch, MdChevronRight } from "react-icons/md";
import { Card, PageShell, SectionHeader, StatusChip, TableState } from "../../components/layout/PageShell.jsx";
import { useDispatch, useSelector } from "react-redux";
import { fetchSuppliers } from "../../features/supplier/supplierSlice.js";
import { fetchPurchases } from "../../features/purchase/purchaseSlice.js";

const PRIMARY = "#1ec2bc";

export default function SupplierAccountList() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { items: suppliers, loading } = useSelector((state) => state.suppliers);
  const { items: purchases } = useSelector((state) => state.purchases);

  useEffect(() => {
    dispatch(fetchSuppliers());
    dispatch(fetchPurchases());
  }, [dispatch]);

  const [search, setSearch] = useState("");

  const supplierRows = useMemo(() => {
    const dueMap = new Map();
    for (const p of purchases) {
      const due = parseFloat(p.to_be_paid || 0);
      const id = p.supplier_id;
      if (!dueMap.has(id)) dueMap.set(id, { totalDue: 0, orderCount: 0 });
      const entry = dueMap.get(id);
      entry.totalDue += due;
      if (due > 0) entry.orderCount += 1;
    }

    return suppliers.map((s) => {
      const stats = dueMap.get(s.id) || { totalDue: 0, orderCount: 0 };
      return {
        ...s,
        outstanding: stats.totalDue,
        unpaidOrders: stats.orderCount,
      };
    });
  }, [suppliers, purchases]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return supplierRows;
    return supplierRows.filter(
      (s) =>
        String(s.supplier_name || "").toLowerCase().includes(q) ||
        String(s.phone || "").includes(q) ||
        String(s.email || "").toLowerCase().includes(q) ||
        String(s.contact_person || "").toLowerCase().includes(q)
    );
  }, [supplierRows, search]);

  return (
    <PageShell>
      <div className="mx-auto max-w-screen-2xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">Supplier Accounts</h1>
          <p className="text-sm text-slate-400">Browse all suppliers and open their account details.</p>
        </div>

        <Card className="border-l-[6px] border-l-[#1ec2bc] p-5">
          <SectionHeader
            title="Supplier Accounts"
            description="Browse all suppliers and open their account details."
            icon={<MdFactory className="h-5 w-5 text-[#149490]" />}
            action={
              <div className="flex items-center gap-3">
                <div className="relative">
                  <MdSearch className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search supplier, phone, or email..."
                    className="h-9 w-64 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-[12px] outline-none transition focus:border-[#1ec2bc] focus:bg-white focus:ring-2 focus:ring-[#1ec2bc]/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    dispatch(fetchSuppliers());
                    dispatch(fetchPurchases());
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
                  <th className="px-6 py-3">Supplier</th>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Payment Terms</th>
                  <th className="px-6 py-3 text-center">Status</th>
                  <th className="px-6 py-3 text-right">Opening Balance</th>
                  <th className="px-6 py-3 text-right">Credit Limit</th>
                  <th className="px-6 py-3 text-right">Due</th>
                  <th className="w-10 px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="9">
                      <TableState message="Loading suppliers..." />
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="9">
                      <TableState message="No suppliers found." />
                    </td>
                  </tr>
                ) : (
                  filtered.map((s, idx) => (
                    <tr
                      key={s.id}
                      onClick={() => navigate(`/finance/supplier-account/${s.id}`)}
                      className="group cursor-pointer transition-colors hover:bg-[#1ec2bc]/5"
                    >
                      <td className="px-6 py-3.5 font-mono text-[11px] text-slate-400">{idx + 1}</td>
                      <td className="px-6 py-3.5">
                        <p className="text-[13px] font-semibold text-slate-800">{s.supplier_name}</p>
                        {s.contact_person && <p className="text-[11px] text-slate-400">{s.contact_person}</p>}
                      </td>
                      <td className="px-6 py-3.5 text-[12px] text-slate-500">
                        <p>{s.phone || "—"}</p>
                        {s.email && <p className="text-[11px] text-slate-400">{s.email}</p>}
                      </td>
                      <td className="px-6 py-3.5 text-[12px] text-slate-600">{s.payment_terms || "—"}</td>
                      <td className="px-6 py-3.5 text-center">
                        <StatusChip enabled={s.status === 1 || s.status === true} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <p className="font-mono text-[12px] font-semibold text-slate-600">
                          PKR {Number(s.opening_balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <p className="font-mono text-[12px] font-semibold text-slate-600">
                          {s.credit_limit != null
                            ? `PKR ${Number(s.credit_limit).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                            : "—"}
                        </p>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <p className={`font-mono text-[13px] font-bold ${s.outstanding > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                          PKR {s.outstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                        {s.unpaidOrders > 0 && (
                          <p className="text-[10px] font-semibold text-amber-600">
                            {s.unpaidOrders} unpaid order{s.unpaidOrders !== 1 ? "s" : ""}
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