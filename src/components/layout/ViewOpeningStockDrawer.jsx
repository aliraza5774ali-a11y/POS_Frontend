import { MdClose } from "react-icons/md";
import { money, fmtDate } from "../ui/OpeningStockUi";

export default function ViewOpeningStockDrawer({ open, onClose, snapshot, loading }) {
  if (!open) return null;

  const items = snapshot?.items || [];
  const grandQty = items.reduce((sum, i) => sum + (Number(i.opening_quantity) || 0), 0);
  const grandCostValue = items.reduce(
    (sum, i) => sum + (Number(i.opening_quantity) || 0) * (Number(i.cost_price) || 0),
    0
  );
  const grandSaleValue = items.reduce(
    (sum, i) => sum + (Number(i.opening_quantity) || 0) * (Number(i.sale_price) || 0),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div className="flex h-full w-full max-w-xl flex-col overflow-hidden bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Snapshot Details</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <MdClose className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
            Loading snapshot...
          </div>
        ) : !snapshot ? (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
            Snapshot not found.
          </div>
        ) : (
          <>
            <div className="border-b border-slate-100 px-6 py-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Snapshot Number</p>
                  <p className="font-mono font-bold text-slate-800">{snapshot.snapshot_no}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Snapshot Date</p>
                  <p className="font-medium text-slate-800">{fmtDate(snapshot.snapshot_date)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Business Unit</p>
                  <p className="font-medium text-slate-800">{snapshot.business_unit_name || "-"}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Created By</p>
                  <p className="font-medium text-slate-800">{snapshot.created_by_name || "-"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[11px] font-semibold uppercase text-slate-400">Remarks</p>
                  <p className="font-medium text-slate-800">{snapshot.remarks || "-"}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] font-bold uppercase text-slate-400">
                    <th className="pb-2">Item</th>
                    <th className="pb-2">Unit</th>
                    <th className="pb-2 text-right">Opening Qty</th>
                    <th className="pb-2 text-right">Cost Price</th>
                    <th className="pb-2 text-right">Sale Price</th>
                    <th className="pb-2 text-right">Total Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No items on this snapshot.
                      </td>
                    </tr>
                  ) : (
                    items.map((item, idx) => (
                      <tr key={item.id ?? idx}>
                        <td className="py-2 font-semibold text-slate-800">{item.item_name}</td>
                        <td className="py-2 text-slate-600">{item.unit_name || "-"}</td>
                        <td className="py-2 text-right text-slate-700">{Number(item.opening_quantity || 0).toLocaleString()}</td>
                        <td className="py-2 text-right text-slate-700">{money(item.cost_price)}</td>
                        <td className="py-2 text-right text-slate-700">{money(item.sale_price)}</td>
                        <td className="py-2 text-right font-semibold text-slate-800">
                          {money((Number(item.opening_quantity) || 0) * (Number(item.cost_price) || 0))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-end gap-6 border-t border-slate-100 px-6 py-4 text-xs">
              <span className="text-slate-500">
                Grand Quantity: <span className="font-bold text-slate-800">{grandQty.toLocaleString()}</span>
              </span>
              <span className="text-slate-500">
                Grand Cost Value: <span className="font-bold text-slate-800">{money(grandCostValue)}</span>
              </span>
              <span className="text-slate-500">
                Grand Sale Value: <span className="font-bold text-slate-800">{money(grandSaleValue)}</span>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}