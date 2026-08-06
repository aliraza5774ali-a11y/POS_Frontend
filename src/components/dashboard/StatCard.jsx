// src/components/dashboard/StatCard.jsx

import React from "react";
import {
  DollarSign,
  ShoppingBag,
  Wallet,
  TrendingUp,
} from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
} from "recharts";

const iconMap = {
  DollarSign,
  ShoppingBag,
  Wallet,
  TrendingUp,
};

export function StatCard({
  icon,
  title,
  value,
  growth,
  growthDirection,
  growthColor,
  sparkColor,
  data,
  dataKey,
}) {
  const IconComponent = iconMap[icon];
  const growthColorClasses =
    growthColor === "green"
      ? "text-emerald-600 dark:text-emerald-400"
      : growthColor === "red"
      ? "text-rose-600 dark:text-rose-400"
      : "text-slate-600 dark:text-slate-400";

  const growthBgClasses =
    growthColor === "green"
      ? "bg-emerald-50 dark:bg-emerald-900/20"
      : growthColor === "red"
      ? "bg-rose-50 dark:bg-rose-900/20"
      : "bg-slate-50 dark:bg-slate-900/20";

  const arrow =
    growthDirection === "up" ? "▲" : growthDirection === "down" ? "▼" : "";

  return (
    <div
      className="group rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
      aria-label={title}
    >
      <div className="flex h-full flex-col p-6">
        {/* Top row */}
        <div className="mb-4 flex items-start justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-700 ring-1 ring-slate-100 transition-colors duration-200 group-hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700">
            {IconComponent && (
              <IconComponent className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${growthBgClasses} ${growthColorClasses}`}
          >
            {arrow && (
              <span className="mr-1 text-[10px]" aria-hidden="true">
                {arrow}
              </span>
            )}
            <span>{growth}</span>
          </div>
        </div>

        {/* Middle */}
        <div className="mb-1">
          <p className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {value}
          </p>
        </div>

        {/* Bottom */}
        <div className="mb-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {title}
          </p>
        </div>

        {/* Sparkline */}
        <div className="mt-auto h-10">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={sparkColor}
                fill={sparkColor}
                fillOpacity={0.12}
                strokeWidth={2}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}