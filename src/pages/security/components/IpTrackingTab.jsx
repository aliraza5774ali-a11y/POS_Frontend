import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Search, Globe, ChevronLeft, ChevronRight } from "lucide-react";
import { fetchIpLogs } from "../../../features/accessControl/accessControlSlice";

const PAGE_SIZE = 20;

const AccessControlIpTracking = () => {
  const dispatch = useDispatch();
  const { ipLogs: logs, ipLogsTotal: total, loading } = useSelector(
    (state) => state.accessControl
  );

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchIpLogs({ page, limit: PAGE_SIZE, search: search || undefined }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    dispatch(fetchIpLogs({ page: 1, limit: PAGE_SIZE, search: search || undefined }));
  };

  const totalPages = Math.max(1, Math.ceil((total || 0) / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border-l-4 sm:border-l-8 border-blue-600 overflow-hidden">
        {/* Header */}
        <div className="py-4 px-4 border-b border-slate-100 flex flex-row items-center justify-between gap-4 flex-wrap">
          <h2 className="text-base font-semibold flex items-center gap-2 text-slate-800">
            <Globe size={18} className="text-blue-600" />
            IP Tracking
          </h2>
          <form onSubmit={handleSearch} className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user or IP..."
              className="w-full pl-8 h-9 text-sm rounded-md border border-slate-200 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </form>
        </div>

        {/* Table */}
        <div className="p-2 sm:p-4 overflow-x-auto">
          {loading ? (
            <div className="text-center py-10 text-slate-400 text-sm">Loading logs...</div>
          ) : !logs || logs.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm">No activity found</div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-100">
                  <th className="py-2 px-2 font-medium">User</th>
                  <th className="py-2 px-2 font-medium">IP Address</th>
                  <th className="py-2 px-2 font-medium">Action</th>
                  <th className="py-2 px-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-2 px-2 font-medium text-slate-800">
                      {log.username || log.user_name || "—"}
                    </td>
                    <td className="py-2 px-2 font-mono text-xs text-slate-600">{log.ip_address}</td>
                    <td className="py-2 px-2 text-slate-500">{log.action || "Login"}</td>
                    <td className="py-2 px-2 text-slate-500">
                      {log.created_at ? new Date(log.created_at).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
          <p className="text-xs text-slate-400">
            Page {page} of {totalPages} &middot; {total || 0} records
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccessControlIpTracking;