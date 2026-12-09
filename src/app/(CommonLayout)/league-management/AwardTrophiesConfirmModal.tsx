/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { myFetch } from "@/utils/myFetch";

interface AwardTrophiesConfirmModalProps {
  league: any;
  isOpen: boolean;
  onClose: () => void;
}

const AwardTrophiesConfirmModal = ({
  league,
  isOpen,
  onClose,
}: AwardTrophiesConfirmModalProps) => {
  const [awarding, setAwarding] = useState(false);

  if (!league) return null;

  const leagueName = league.leagueName || league.title || "this league";

  const handleConfirm = async () => {
    setAwarding(true);
    try {
      const res = await myFetch(
        `/trophy-room/admin/auto-award-league/${league._id}`,
        { method: "POST" }
      );
      if (res.success) {
        const d = res.data || {};
        const totalAwarded =
          (d.leagueChampions?.awardedCount || 0) +
          (d.goldenBoot?.awardedCount || 0) +
          (d.goldenGlove?.awardedCount || 0);
        toast.success(
          `Processed league trophies for ${leagueName}! (${totalAwarded} player awards granted)`
        );
        onClose();
      } else {
        toast.error(res.message || "Failed to auto-award league trophies");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to auto-award league trophies");
    } finally {
      setAwarding(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-[440px] p-0 overflow-hidden bg-white border border-slate-200 rounded-xl shadow-xl"
      >
        <div className="px-6 pt-5 pb-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900">
                Award League Trophies
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-0.5">{leagueName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-4 space-y-3 text-xs text-slate-600">
          <p>
            This will automatically calculate and award trophies from the
            league&apos;s current standings and player stats:
          </p>
          <ul className="space-y-1.5 bg-slate-50 border border-slate-200/80 rounded-lg p-3 text-slate-700 font-medium">
            <li>• League Champions (Top team in Point Table)</li>
            <li>• Golden Boot (Top goal scorer)</li>
            <li>• Golden Glove (Top clean sheets)</li>
          </ul>
          <p className="text-[11px] text-slate-500">
            Players who already received these trophies for this league will be
            automatically skipped.
          </p>
        </div>

        <div className="px-6 py-3.5 bg-slate-50/80 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={awarding}
            onClick={onClose}
            className="px-4 py-1.5 rounded-md text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={awarding}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>{awarding ? "Awarding..." : "Confirm & Award"}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AwardTrophiesConfirmModal;
