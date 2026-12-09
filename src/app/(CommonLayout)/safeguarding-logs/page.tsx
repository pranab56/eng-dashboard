/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useHeaders } from "@/hooks/useHeaders";
import { myFetch } from "@/utils/myFetch";
import { toast } from "sonner";
import dayjs from "dayjs";
import { RefreshCw, ShieldCheck } from "lucide-react";

const AUDIT_ACTIONS = [
  "",
  "TROPHY_AWARDED",
  "TROPHY_REVOKED",
  "CONSENT_UPDATED",
  "MEDIA_APPROVED",
  "MEDIA_DECLINED",
  "MEDIA_UNDO",
  "MEDIA_REPORTED",
];

const getActionBadgeStyle = (action: string) => {
  switch (action) {
    case "TROPHY_AWARDED":
    case "MEDIA_APPROVED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "TROPHY_REVOKED":
    case "MEDIA_DECLINED":
    case "MEDIA_REPORTED":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "CONSENT_UPDATED":
      return "bg-blue-50 text-blue-700 border-blue-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
};

export default function SafeguardingLogsPage() {
  const { setHeaders } = useHeaders();
  const [logs, setLogs] = useState<any[]>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setHeaders({
      title: "Safeguarding Audit Logs",
      des: "Complete audit trail of approvals, declines, parental consent, trophy awards & reports",
    });
  }, [setHeaders]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
      });
      if (actionFilter) params.set("action", actionFilter);

      const res = await myFetch(`/safeguarding/audit-logs?${params.toString()}`);
      if (res.success) {
        setLogs(Array.isArray(res.data) ? res.data : []);
        setTotalPage(res.pagination?.totalPage || 1);
      } else {
        toast.error(res.message || "Failed to load audit logs");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const formatUser = (u: any) =>
    u
      ? `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
        u.userName ||
        "User"
      : "System";

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-semibold text-slate-600">
            Filter Action:
          </span>
          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-white text-slate-800"
          >
            {AUDIT_ACTIONS.map((a) => (
              <option key={a || "all"} value={a}>
                {a || "All Actions"}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={fetchLogs}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Target Player</th>
              <th className="py-3 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {loading && logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  Loading audit logs...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  No audit logs recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                    {dayjs(log.createdAt).format("DD MMM YYYY, HH:mm:ss")}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getActionBadgeStyle(
                        log.action
                      )}`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    {formatUser(log.actor)}
                    {log.actor?.role && (
                      <span className="ml-1.5 text-[10px] text-slate-400">
                        ({log.actor.role})
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-700">
                    {log.targetUser ? formatUser(log.targetUser) : "—"}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600 max-w-md truncate">
                    {JSON.stringify(log.metadata || {})}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPage > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-slate-600">
            Page {page} of {totalPage}
          </span>
          <button
            type="button"
            disabled={page >= totalPage}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
