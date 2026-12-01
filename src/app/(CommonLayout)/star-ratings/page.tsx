"use client";

import SubmitButton from "@/components/buttons/SubmitButton";
import { useHeaders } from "@/hooks/useHeaders";
import {
  useGetStarRatingConfigQuery,
  useUpdateStarRatingConfigMutation,
} from "@/features/starRating/starRatingApi";
import { zodResolver } from "@hookform/resolvers/zod";
import { Star, RotateCcw, Info } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

const starRatingSchema = z
  .object({
    twoStarMin: z.number().int().min(1, "2-Star minimum must be at least 1"),
    threeStarMin: z.number().int().min(2, "3-Star minimum must be at least 2"),
    fourStarMin: z.number().int().min(3, "4-Star minimum must be at least 3"),
    fiveStarMin: z.number().int().min(4, "5-Star minimum must be at least 4"),
  })
  .refine((data) => data.twoStarMin < data.threeStarMin, {
    message: "3-Star minimum must be greater than 2-Star minimum",
    path: ["threeStarMin"],
  })
  .refine((data) => data.threeStarMin < data.fourStarMin, {
    message: "4-Star minimum must be greater than 3-Star minimum",
    path: ["fourStarMin"],
  })
  .refine((data) => data.fourStarMin < data.fiveStarMin, {
    message: "5-Star minimum must be greater than 4-Star minimum",
    path: ["fiveStarMin"],
  });

type StarRatingFormValues = z.infer<typeof starRatingSchema>;

const formatCoins = (val: number) => {
  if (!Number.isFinite(val)) return "0";
  return Math.max(0, Math.floor(val)).toLocaleString("en-US");
};

export default function StarRatingsPage() {
  const { setHeaders } = useHeaders();
  const { data: starData, isLoading } = useGetStarRatingConfigQuery({});
  const [updateStarRating, { isLoading: isUpdating }] =
    useUpdateStarRatingConfigMutation();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<StarRatingFormValues>({
    resolver: zodResolver(starRatingSchema),
    defaultValues: {
      twoStarMin: 500000,
      threeStarMin: 1500000,
      fourStarMin: 2000000,
      fiveStarMin: 3000000,
    },
  });

  useEffect(() => {
    setHeaders({
      title: "Star Rating Settings",
      des: "Configure ENG Coins thresholds for 1-Star to 5-Star player rating tiers.",
    });
  }, [setHeaders]);

  useEffect(() => {
    if (starData?.data) {
      const d = starData.data;
      reset({
        twoStarMin: Number(d.twoStarMin) || 500000,
        threeStarMin: Number(d.threeStarMin) || 1500000,
        fourStarMin: Number(d.fourStarMin) || 2000000,
        fiveStarMin: Number(d.fiveStarMin) || 3000000,
      });
    }
  }, [starData, reset]);

  const twoMin = Number(watch("twoStarMin")) || 0;
  const threeMin = Number(watch("threeStarMin")) || 0;
  const fourMin = Number(watch("fourStarMin")) || 0;
  const fiveMin = Number(watch("fiveStarMin")) || 0;

  const previewLevels = [
    {
      star: 1,
      label: "1-Star Player",
      range: twoMin > 0 ? `Under ${formatCoins(twoMin)}` : "0",
    },
    {
      star: 2,
      label: "2-Star Player",
      range:
        threeMin > twoMin
          ? `${formatCoins(twoMin)} - ${formatCoins(threeMin - 1)}`
          : "Invalid range",
    },
    {
      star: 3,
      label: "3-Star Player",
      range:
        fourMin > threeMin
          ? `${formatCoins(threeMin)} - ${formatCoins(fourMin - 1)}`
          : "Invalid range",
    },
    {
      star: 4,
      label: "4-Star Player",
      range:
        fiveMin > fourMin
          ? `${formatCoins(fourMin)} - ${formatCoins(fiveMin - 1)}`
          : "Invalid range",
    },
    {
      star: 5,
      label: "5-Star Player",
      range: `${formatCoins(fiveMin)}+`,
    },
  ];

  const handleResetDefaults = () => {
    reset({
      twoStarMin: 500000,
      threeStarMin: 1500000,
      fourStarMin: 2000000,
      fiveStarMin: 3000000,
    });
  };

  const onSubmit = async (values: StarRatingFormValues) => {
    try {
      const res = await updateStarRating(values).unwrap();
      if (res?.success) {
        toast.success(
          res.message || "Star rating thresholds updated successfully!"
        );
      }
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      toast.error(
        errorObj?.data?.message ||
          errorObj?.message ||
          "Failed to update star rating thresholds."
      );
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 flex items-center justify-center min-h-[320px]">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin" />
        <span className="ml-3 text-sm text-slate-600 font-medium">
          Loading Star Rating Configuration...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Threshold Editor Form */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                ENG Coins Thresholds
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Set the minimum ENG Coins required to reach each star level.
                Ranges are calculated automatically without gaps or overlaps.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-5">
            {/* 1-Star Read-only Info */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= 1
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    1-Star Player (Base Tier)
                  </p>
                  <p className="text-xs text-slate-500">
                    Automatically covers 0 up to 2-Star minimum minus 1
                  </p>
                </div>
              </div>
              <span className="text-sm font-semibold text-slate-700 tabular-nums">
                {twoMin > 0 ? `Under ${formatCoins(twoMin)}` : "0"}
              </span>
            </div>

            {/* Editable Tiers: 2-Star to 5-Star */}
            {[
              {
                star: 2,
                name: "twoStarMin" as const,
                title: "2-Star Player Minimum ENG Coins",
                hint: "Players reach 2 stars starting at this coin balance.",
                error: errors.twoStarMin?.message,
              },
              {
                star: 3,
                name: "threeStarMin" as const,
                title: "3-Star Player Minimum ENG Coins",
                hint: "Must be higher than 2-Star minimum.",
                error: errors.threeStarMin?.message,
              },
              {
                star: 4,
                name: "fourStarMin" as const,
                title: "4-Star Player Minimum ENG Coins",
                hint: "Must be higher than 3-Star minimum.",
                error: errors.fourStarMin?.message,
              },
              {
                star: 5,
                name: "fiveStarMin" as const,
                title: "5-Star Player Minimum ENG Coins",
                hint: "Top tier. Players with this balance or higher earn 5 stars.",
                error: errors.fiveStarMin?.message,
              },
            ].map((field) => (
              <div
                key={field.name}
                className="p-4 rounded-lg border border-slate-200 bg-white space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={field.name}
                    className="text-sm font-semibold text-slate-900 flex items-center gap-2.5"
                  >
                    <span className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= field.star
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          }`}
                        />
                      ))}
                    </span>
                    <span>{field.title}</span>
                  </label>
                </div>

                <input
                  id={field.name}
                  type="number"
                  min={1}
                  step={1}
                  {...register(field.name, { valueAsNumber: true })}
                  className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm font-medium text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                />

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">{field.hint}</span>
                  {field.error && (
                    <span className="text-red-600 font-medium">
                      {field.error}
                    </span>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-2 flex items-center justify-end gap-3">
              <SubmitButton
                title="Save Star Rating Thresholds"
                isLoading={isUpdating}
              />
            </div>
          </form>
        </div>

        {/* Right: Live Mobile App Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="pb-4 border-b border-slate-100">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                Live App Preview
              </span>
              <h3 className="text-xl font-bold text-slate-900 mt-2">
                Star Ratings
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Earn membership points to climb the ranks. Your stars update
                automatically.
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-amber-300/80 divide-y divide-slate-100 overflow-hidden">
              {previewLevels.map((lvl) => (
                <div
                  key={lvl.star}
                  className="p-4 flex items-center justify-between gap-3 bg-white"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= lvl.star
                              ? "fill-amber-400 text-amber-400"
                              : "text-amber-300"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {lvl.label}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-slate-700 tabular-nums">
                      {lvl.range}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
              <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                Changes saved here are immediately served via{" "}
                <code className="px-1 py-0.5 bg-slate-200/70 rounded text-slate-800">
                  GET /api/v1/star-rating
                </code>{" "}
                for the mobile app and player profiles.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
