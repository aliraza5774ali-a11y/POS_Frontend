// src/components/dashboard/StatsCards.jsx

import React from "react";
import { stats } from "../../data/dashboardData";
import { StatCard } from "./StatCard";

export function StatsCards() {
  return (
    <section
      aria-label="Key statistics"
      className="mb-8 space-y-4"
    >
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Overview
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            High-level performance for your store.
          </p>
        </div>
      </header>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.id} {...stat} />
        ))}
      </div>
    </section>
  );
}