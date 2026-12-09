/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useHeaders } from "@/hooks/useHeaders";
import { myFetch } from "@/utils/myFetch";
import { toast } from "sonner";
import dayjs from "dayjs";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  Flag,
  Film,
  Image as ImageIcon,
  RefreshCw,
} from "lucide-react";

type QueueStatus = "pending" | "approved" | "declined";
type QueueKind = "all" | "story" | "highlight";

export default function MediaModerationPage() {
  const { setHeaders } = useHeaders();
  const [activeTab, setActiveTab] = useState<"queue" | "reports">("queue");
  const [statusFilter, setStatusFilter] = useState<QueueStatus>("pending");
  const [kindFilter, setKindFilter] = useState<QueueKind>("all");
  const [items, setItems] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPage, setTotalPage] = useState(1);

  useEffect(() => {
    setHeaders({
      title: "Stories & Highlights Moderation",
      des: "Admin approval queue for 24h stories, parent highlights & safeguarding reports",
    });
  }, [setHeaders]);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        limit: "12",
      });
      if (kindFilter !== "all") params.set("kind", kindFilter);

      const res = await myFetch(`/media/admin/queue?${params.toString()}`);
      if (res.success) {
        setItems(Array.isArray(res.data) ? res.data : []);
        setTotalPage(res.pagination?.totalPage || 1);
      } else {
        toast.error(res.message || "Failed to load approval queue");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load approval queue");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, kindFilter, page]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await myFetch(`/media/admin/reports?status=open`);
      if (res.success) {
        setReports(Array.isArray(res.data) ? res.data : []);
      } else {
        toast.error(res.message || "Failed to load reports");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "queue") {
      fetchQueue();
    } else {
      fetchReports();
    }
  }, [activeTab, fetchQueue, fetchReports]);

  const handleApprove = async (mediaId: string) => {
    setActionId(mediaId);
    try {
      const res = await myFetch(`/media/admin/${mediaId}/approve`, {
        method: "POST",
      });
      if (res.success) {
        toast.success("Approved and published");
        fetchQueue();
      } else {
        toast.error(res.message || "Could not approve media");
      }
    } finally {
      setActionId(null);
    }
  };

  const handleDecline = async (mediaId: string) => {
    const reason = window.prompt("Reason for declining (optional):") ?? "";
    setActionId(mediaId);
    try {
      const res = await myFetch(`/media/admin/${mediaId}/decline`, {
        method: "POST",
        body: { reason },
      });
      if (res.success) {
        toast.success("Media declined");
        fetchQueue();
      } else {
        toast.error(res.message || "Could not decline media");
      }
    } finally {
      setActionId(null);
    }
  };

  const handleUndo = async (mediaId: string) => {
    setActionId(mediaId);
    try {
      const res = await myFetch(`/media/admin/${mediaId}/undo`, {
        method: "POST",
      });
      if (res.success) {
        toast.success("Decision reverted to pending");
        fetchQueue();
      } else {
        toast.error(res.message || "Could not undo decision");
      }
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (mediaId: string) => {
    if (!window.confirm("Permanently remove this media from the app?")) return;
    setActionId(mediaId);
    try {
      const res = await myFetch(`/media/${mediaId}`, {
        method: "DELETE",
      });
      if (res.success) {
        toast.success("Media removed");
        if (activeTab === "queue") fetchQueue();
        else fetchReports();
      } else {
        toast.error(res.message || "Failed to remove media");
      }
    } finally {
      setActionId(null);
    }
  };

  const getPlayerName = (p: any) =>
    `${p?.firstName || ""} ${p?.lastName || ""}`.trim() ||
    p?.userName ||
    "Player";

  return (
    <div className="p-6 space-y-6">
      {/* Top Tabs & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("queue")}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "queue"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Approval Queue
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reports")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "reports"
                ? "bg-rose-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Flag className="w-3.5 h-3.5" />
            Reported Content
          </button>
        </div>

        <button
          type="button"
          onClick={() => (activeTab === "queue" ? fetchQueue() : fetchReports())}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {activeTab === "queue" && (
        <>
          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1">
                Status:
              </span>
              {(["pending", "approved", "declined"] as QueueStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setStatusFilter(s);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                    statusFilter === s
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1">
                Type:
              </span>
              {(["all", "story", "highlight"] as QueueKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setKindFilter(k);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                    kindFilter === k
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {k === "all" ? "All" : k === "story" ? "Stories (24h)" : "Highlights"}
                </button>
              ))}
            </div>
          </div>

          {/* Queue Grid */}
          {loading && items.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
              Loading approval queue...
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
              No {statusFilter} items found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {items.map((item) => {
                const isBusy = actionId === item._id;
                return (
                  <div
                    key={item._id}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col shadow-2xs"
                  >
                    {/* Media Preview */}
                    <div className="relative bg-slate-950 aspect-video flex items-center justify-center overflow-hidden">
                      {item.mediaType === "video" ? (
                        <video
                          src={item.url}
                          controls
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <img
                          src={item.url}
                          alt={item.title || "Story media"}
                          className="w-full h-full object-contain"
                        />
                      )}
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/75 text-white">
                        {item.mediaType === "video" ? (
                          <Film className="w-3 h-3 text-amber-400" />
                        ) : (
                          <ImageIcon className="w-3 h-3 text-amber-400" />
                        )}
                        {item.kind === "story" ? "24h Story" : `Highlight · ${item.category || "Video"}`}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {getPlayerName(item.player)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.team?.teamName || "No team"} ·{" "}
                              {item.player?.ageGroup || "N/A"}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono text-slate-400">
                            {dayjs(item.createdAt).format("DD MMM, HH:mm")}
                          </span>
                        </div>

                        {item.title && (
                          <p className="text-xs font-medium text-slate-800 bg-slate-50 px-2.5 py-1.5 rounded-md border border-slate-100">
                            {item.title}
                          </p>
                        )}

                        <p className="text-[11px] text-slate-500">
                          Uploaded by:{" "}
                          <span className="font-semibold text-slate-700">
                            {getPlayerName(item.uploadedBy)}
                          </span>
                        </p>

                        {/* Parental Consent Badge */}
                        <div
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                            item.canApprove
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {item.canApprove ? (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Parental Consent Granted
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Missing Parental Consent (Approve Disabled)
                            </>
                          )}
                        </div>

                        {item.declineReason && (
                          <p className="text-xs text-rose-600">
                            Declined: {item.declineReason}
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                        {item.status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={!item.canApprove || isBusy}
                              onClick={() => handleApprove(item._id)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDecline(item._id)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-40 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Decline
                            </button>
                          </>
                        )}

                        {item.status !== "pending" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUndo(item._id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Undo to Pending
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(item._id)}
                          title="Remove media"
                          className="inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPage > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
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
        </>
      )}

      {activeTab === "reports" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading && reports.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading reports...
            </div>
          ) : reports.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No open reports.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.map((rep) => (
                <div
                  key={rep._id}
                  className="p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                        {rep.media?.kind === "story" ? "Story" : "Highlight"}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {dayjs(rep.createdAt).format("DD MMM YYYY, HH:mm")}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      Reason: {rep.reason}
                    </p>
                    <p className="text-xs text-slate-500">
                      Reported by: {getPlayerName(rep.reportedBy)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {rep.media?.url && (
                      <a
                        href={rep.media.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        View Media
                      </a>
                    )}
                    {rep.media?._id && !rep.media?.deletedAt && (
                      <button
                        type="button"
                        disabled={actionId === rep.media._id}
                        onClick={() => handleDelete(rep.media._id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove Content
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
