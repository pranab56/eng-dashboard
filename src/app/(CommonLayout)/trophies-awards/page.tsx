/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useHeaders } from "@/hooks/useHeaders";
import { myFetch } from "@/utils/myFetch";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import dayjs from "dayjs";
import {
  Trophy,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  RefreshCw,
  Award,
  Coins,
  X,
  UserPlus,
  Search,
} from "lucide-react";

const ICON_OPTIONS = [
  { value: "league", label: "League Trophy" },
  { value: "tournament", label: "Tournament Cup" },
  { value: "medal", label: "Medal" },
  { value: "star", label: "Star Award" },
  { value: "boot", label: "Golden Boot" },
  { value: "glove", label: "Golden Glove" },
];

const emptyForm = {
  name: "",
  metal: "gold" as "gold" | "silver",
  category: "award" as "title" | "award",
  iconKey: "star" as "league" | "tournament" | "medal" | "star" | "boot" | "glove",
  howEarned: "Awarded by an admin",
  defaultCoins: 25000,
};

export default function TrophiesAwardsPage() {
  const { setHeaders } = useHeaders();
  const [activeTab, setActiveTab] = useState<"types" | "awards">("types");
  const [types, setTypes] = useState<any[]>([]);
  const [awards, setAwards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Manual Award to Player modal state
  const [isAwardPlayerOpen, setIsAwardPlayerOpen] = useState(false);
  const [playerSearch, setPlayerSearch] = useState("");
  const [playerPage, setPlayerPage] = useState(1);
  const [playerTotalPage, setPlayerTotalPage] = useState(1);
  const [playerTotal, setPlayerTotal] = useState(0);
  const [players, setPlayers] = useState<any[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [awardingPlayer, setAwardingPlayer] = useState(false);
  const [awardForm, setAwardForm] = useState({
    playerId: "",
    trophyKey: "",
    eventName: "",
    coins: 25000,
  });

  useEffect(() => {
    setHeaders({
      title: "Trophies & Awards",
      des: "Create custom player awards, manage trophy types & undo recent awards",
    });
  }, [setHeaders]);

  const fetchTypes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await myFetch("/trophy-room/types?includeInactive=true");
      if (res.success) {
        setTypes(Array.isArray(res.data) ? res.data : []);
      } else {
        toast.error(res.message || "Failed to load trophy types");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAwards = useCallback(async () => {
    setLoading(true);
    try {
      const res = await myFetch("/trophy-room/admin/awards?limit=50");
      if (res.success) {
        setAwards(Array.isArray(res.data) ? res.data : []);
      } else {
        toast.error(res.message || "Failed to load recent awards");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "types") fetchTypes();
    else fetchAwards();
  }, [activeTab, fetchTypes, fetchAwards]);

  const openCreateModal = () => {
    setEditingType(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (item: any) => {
    setEditingType(item);
    setForm({
      name: item.name || "",
      metal: item.metal === "silver" ? "silver" : "gold",
      category: item.category === "title" ? "title" : "award",
      iconKey: item.iconKey || "star",
      howEarned: item.howEarned || "",
      defaultCoins: Number(item.defaultCoins) || 0,
    });
    setIsModalOpen(true);
  };

  const handleSaveType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Award name is required");
      return;
    }
    setSaving(true);
    try {
      const res = editingType
        ? await myFetch(`/trophy-room/admin/types/${editingType._id}`, {
            method: "PATCH",
            body: form,
          })
        : await myFetch("/trophy-room/admin/types", {
            method: "POST",
            body: form,
          });

      if (res.success) {
        toast.success(
          editingType ? "Award updated successfully" : "New award created!"
        );
        setIsModalOpen(false);
        fetchTypes();
      } else {
        toast.error(res.message || "Failed to save award");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: any) => {
    setBusyId(item._id);
    try {
      const res = await myFetch(`/trophy-room/admin/types/${item._id}`, {
        method: "PATCH",
        body: { isActive: !item.isActive },
      });
      if (res.success) {
        toast.success(item.isActive ? "Award deactivated" : "Award activated");
        fetchTypes();
      } else {
        toast.error(res.message || "Update failed");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteType = async (item: any) => {
    if (!window.confirm(`Remove "${item.name}"?`)) return;
    setBusyId(item._id);
    try {
      const res = await myFetch(`/trophy-room/admin/types/${item._id}`, {
        method: "DELETE",
      });
      if (res.success) {
        toast.success(
          res.data?.deactivated
            ? "Award has existing wins, so it was deactivated"
            : "Award deleted"
        );
        fetchTypes();
      } else {
        toast.error(res.message || "Delete failed");
      }
    } finally {
      setBusyId(null);
    }
  };

  const fetchPlayers = useCallback(async (search = "", page = 1) => {
    setLoadingPlayers(true);
    try {
      const qs = new URLSearchParams({ limit: "20", page: String(page) });
      if (search.trim()) qs.set("searchTerm", search.trim());
      const res = await myFetch(`/player?${qs.toString()}`);
      if (res?.success) {
        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.players || res.data?.result || res.data?.data || [];
        const pag = res.data?.pagination || res.pagination || {};
        setPlayers((prev) => {
          if (page <= 1) return list;
          const seen = new Set(prev.map((p: any) => p._id));
          return [...prev, ...list.filter((p: any) => !seen.has(p._id))];
        });
        setPlayerTotal(Number(pag.total) || list.length);
        setPlayerTotalPage(Math.max(1, Number(pag.totalPage) || 1));
      }
    } catch {
      // ignore search errors
    } finally {
      setLoadingPlayers(false);
    }
  }, []);

  useEffect(() => {
    if (!isAwardPlayerOpen) return;
    const t = setTimeout(() => {
      fetchPlayers(playerSearch, playerPage);
    }, 250);
    return () => clearTimeout(t);
  }, [isAwardPlayerOpen, playerSearch, playerPage, fetchPlayers]);

  const openAwardPlayerModal = () => {
    const activeTypes = types.filter((t) => t.isActive !== false);
    const firstType = activeTypes[0] || types[0];
    setAwardForm({
      playerId: "",
      trophyKey: firstType?.key || "",
      eventName: "",
      coins: firstType?.defaultCoins ?? 25000,
    });
    setPlayerSearch("");
    setPlayerPage(1);
    setIsAwardPlayerOpen(true);
  };

  const handleAwardToPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!awardForm.playerId) {
      toast.error("Please select a player");
      return;
    }
    if (!awardForm.trophyKey) {
      toast.error("Please select an award type");
      return;
    }
    setAwardingPlayer(true);
    try {
      const res = await myFetch("/trophy-room/admin/award", {
        method: "POST",
        body: {
          playerIds: [awardForm.playerId],
          trophyKey: awardForm.trophyKey,
          eventName: awardForm.eventName.trim() || undefined,
          coins: Number(awardForm.coins) || 0,
        },
      });
      if (res?.success) {
        const awardedCount = res.data?.awarded?.length || 0;
        if (awardedCount > 0) {
          toast.success("Award added to player's profile!");
          setIsAwardPlayerOpen(false);
          setActiveTab("awards");
          fetchAwards();
        } else {
          const reason = res.data?.skipped?.[0]?.reason || "Could not award player";
          toast.error(reason);
        }
      } else {
        toast.error(res?.message || "Failed to award player");
      }
    } catch {
      toast.error("Failed to award player");
    } finally {
      setAwardingPlayer(false);
    }
  };

  const handleUndoAward = async (awardId: string) => {
    const reason = window.prompt("Reason for reversing this award:") ?? "";
    setBusyId(awardId);
    try {
      const res = await myFetch(`/trophy-room/admin/award/${awardId}/undo`, {
        method: "POST",
        body: { reason: reason || "Reversed by admin" },
      });
      if (res.success) {
        toast.success("Trophy award reversed & coins refunded");
        fetchAwards();
      } else {
        toast.error(res.message || "Failed to reverse award");
      }
    } finally {
      setBusyId(null);
    }
  };

  const formatUser = (u: any) =>
    u
      ? `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
        u.userName ||
        "Player"
      : "Unknown";

  return (
    <div className="p-6 space-y-6">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("types")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              activeTab === "types"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Award Types
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("awards")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              activeTab === "awards"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Recent Awards (24h Undo)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (activeTab === "types" ? fetchTypes() : fetchAwards())}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openAwardPlayerModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Award to Player
          </button>
          {activeTab === "types" && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add New Award
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Award Types */}
      {activeTab === "types" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {types.map((item) => (
            <div
              key={item._id || item.key}
              className={`bg-white rounded-xl border p-5 flex flex-col justify-between space-y-4 ${
                item.isActive === false
                  ? "border-slate-200 opacity-60"
                  : "border-slate-200"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`h-10 w-10 rounded-lg flex items-center justify-center border ${
                        item.metal === "silver"
                          ? "bg-slate-100 border-slate-300 text-slate-700"
                          : "bg-amber-50 border-amber-200 text-amber-600"
                      }`}
                    >
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {item.name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400">
                        key: {item.key} · icon: {item.iconKey || item.key}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${
                      item.metal === "silver"
                        ? "bg-slate-100 text-slate-700 border-slate-300"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    }`}
                  >
                    {item.metal}
                  </span>
                </div>

                <p className="text-xs text-slate-600">{item.howEarned}</p>

                <div className="flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                    <Coins className="w-3.5 h-3.5" />
                    {Number(item.defaultCoins || 0).toLocaleString()} Coins
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] capitalize">
                    {item.category}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={busyId === item._id}
                  onClick={() => handleToggleActive(item)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    item.isActive === false
                      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {item.isActive === false ? "Activate" : "Active"}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === item._id}
                    onClick={() => handleDeleteType(item)}
                    className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Recent Awards */}
      {activeTab === "awards" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4">Award</th>
                <th className="py-3 px-4">Event / League</th>
                <th className="py-3 px-4">Coins</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {awards.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No trophy awards recorded yet.
                  </td>
                </tr>
              ) : (
                awards.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {dayjs(a.awardedAt).format("DD MMM YYYY, HH:mm")}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {formatUser(a.player)}
                    </td>
                    <td className="py-3 px-4 font-mono">{a.trophyKey}</td>
                    <td className="py-3 px-4 text-slate-700">{a.eventName}</td>
                    <td className="py-3 px-4 font-mono text-amber-700">
                      +{Number(a.coins || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      {a.revokedAt ? (
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-rose-50 text-rose-700 border border-rose-200">
                          Revoked
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Active ({a.source})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {a.canUndo && (
                        <button
                          type="button"
                          disabled={busyId === a._id}
                          onClick={() => handleUndoAward(a._id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Undo
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Manual Award to Player Modal */}
      <Dialog open={isAwardPlayerOpen} onOpenChange={setIsAwardPlayerOpen}>
        <DialogContent className="max-w-lg bg-white p-6 rounded-2xl border border-slate-200 shadow-xl">
          <div className="mb-4 pr-6">
            <DialogTitle className="text-lg font-bold text-slate-900">
              Award to Player Profile
            </DialogTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a player and award type to add directly to their Trophy Room.
            </p>
          </div>

          <form onSubmit={handleAwardToPlayer} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Player *
              </label>
              {awardForm.playerId ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-amber-300 bg-amber-50/70">
                  {(() => {
                    const sel = players.find((p: any) => p._id === awardForm.playerId);
                    const name = sel
                      ? `${sel.firstName || ""} ${sel.lastName || ""}`.trim() ||
                        sel.userName ||
                        "Selected Player"
                      : "Selected Player";
                    const meta = [sel?.ageGroup, sel?.selectTeam?.teamName]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {name}
                        </div>
                        {meta && (
                          <div className="text-[11px] text-slate-500 truncate">
                            {meta}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() =>
                      setAwardForm((prev) => ({ ...prev, playerId: "" }))
                    }
                    className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={playerSearch}
                      onChange={(e) => {
                        setPlayerSearch(e.target.value);
                        setPlayerPage(1);
                      }}
                      placeholder="Search player by name..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <div
                    onScroll={(e) => {
                      const el = e.currentTarget;
                      if (
                        !loadingPlayers &&
                        playerPage < playerTotalPage &&
                        el.scrollTop + el.clientHeight >= el.scrollHeight - 24
                      ) {
                        setPlayerPage((p) => p + 1);
                      }
                    }}
                    className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-slate-50/40"
                  >
                    {loadingPlayers && playerPage === 1 ? (
                      <div className="py-4 text-center text-slate-400">
                        Loading players...
                      </div>
                    ) : players.length === 0 ? (
                      <div className="py-4 text-center text-slate-400">
                        No players found
                      </div>
                    ) : (
                      <>
                        {players.map((p: any) => {
                          const name =
                            `${p.firstName || ""} ${p.lastName || ""}`.trim() ||
                            p.userName ||
                            "Player";
                          const meta = [p.ageGroup, p.selectTeam?.teamName]
                            .filter(Boolean)
                            .join(" · ");
                          return (
                            <button
                              key={p._id}
                              type="button"
                              onClick={() =>
                                setAwardForm((prev) => ({
                                  ...prev,
                                  playerId: p._id,
                                }))
                              }
                              className="w-full px-3 py-2 text-left hover:bg-amber-50 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-800 truncate">
                                  {name}
                                </div>
                                {meta && (
                                  <div className="text-[11px] text-slate-500 truncate">
                                    {meta}
                                  </div>
                                )}
                              </div>
                              <span className="text-[11px] font-semibold text-amber-700 shrink-0">
                                Select
                              </span>
                            </button>
                          );
                        })}
                        {loadingPlayers && playerPage > 1 && (
                          <div className="py-2 text-center text-[11px] text-slate-400">
                            Loading more...
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  {playerTotal > 0 && (
                    <div className="text-[11px] text-slate-400 text-right">
                      Showing {players.length} of {playerTotal} players
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Award Type *
              </label>
              <Select
                value={awardForm.trophyKey}
                onValueChange={(val) => {
                  const found = types.find((t) => t.key === val);
                  setAwardForm((prev) => ({
                    ...prev,
                    trophyKey: val,
                    coins: found?.defaultCoins ?? prev.coins,
                  }));
                }}
              >
                <SelectTrigger className="w-full h-9 rounded-xl border border-slate-200 bg-white text-xs text-slate-900">
                  <SelectValue placeholder="Select award type" />
                </SelectTrigger>
                <SelectContent className="max-h-60 bg-white border-slate-200">
                  {types
                    .filter((t) => t.isActive !== false)
                    .map((t) => (
                      <SelectItem key={t.key} value={t.key}>
                        {t.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Event / Week Label
                </label>
                <input
                  type="text"
                  value={awardForm.eventName}
                  onChange={(e) =>
                    setAwardForm((prev) => ({
                      ...prev,
                      eventName: e.target.value,
                    }))
                  }
                  placeholder="e.g. Week 12 · Dec 2026"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Coins
                </label>
                <input
                  type="number"
                  min={0}
                  value={awardForm.coins}
                  onChange={(e) =>
                    setAwardForm((prev) => ({
                      ...prev,
                      coins: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAwardPlayerOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={awardingPlayer || !awardForm.playerId}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {awardingPlayer ? "Awarding..." : "Give Award"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Award Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-[460px] p-0 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <DialogTitle className="text-base font-bold text-slate-900">
              {editingType ? "Edit Award Type" : "Add New Award Type"}
            </DialogTitle>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveType} className="p-6 space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Award Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Most Improved Player"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Metal
                </label>
                <Select
                  value={form.metal}
                  onValueChange={(val) =>
                    setForm({
                      ...form,
                      metal: val as "gold" | "silver",
                    })
                  }
                >
                  <SelectTrigger className="w-full h-9 text-xs bg-white border-slate-200">
                    <SelectValue placeholder="Select metal" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="gold">Gold</SelectItem>
                    <SelectItem value="silver">Silver</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <Select
                  value={form.category}
                  onValueChange={(val) =>
                    setForm({
                      ...form,
                      category: val as "title" | "award",
                    })
                  }
                >
                  <SelectTrigger className="w-full h-9 text-xs bg-white border-slate-200">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="award">Award</SelectItem>
                    <SelectItem value="title">Title</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Icon Style
                </label>
                <Select
                  value={form.iconKey}
                  onValueChange={(val) =>
                    setForm({ ...form, iconKey: val as any })
                  }
                >
                  <SelectTrigger className="w-full h-9 text-xs bg-white border-slate-200">
                    <SelectValue placeholder="Select icon" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {ICON_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Default Coins
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.defaultCoins}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      defaultCoins: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                How It&apos;s Earned
              </label>
              <input
                type="text"
                value={form.howEarned}
                onChange={(e) =>
                  setForm({ ...form, howEarned: e.target.value })
                }
                placeholder="Awarded by an admin (QR scan)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
              >
                {saving
                  ? "Saving..."
                  : editingType
                    ? "Save Changes"
                    : "Create Award"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
