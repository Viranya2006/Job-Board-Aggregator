"use client";

import React from "react";
import { Briefcase, Sparkles, Bookmark, Building, TrendingUp } from "lucide-react";

interface StatsOverviewProps {
  stats: {
    totalJobs: number;
    newJobsCount: number;
    savedJobsCount: number;
    appliedJobsCount: number;
    totalSources: number;
  };
  activeFilter: string;
  onSelectFilter: (filter: string) => void;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  stats,
  activeFilter,
  onSelectFilter,
}) => {
  const cards = [
    {
      id: "all",
      label: "Total Openings",
      value: stats.totalJobs,
      icon: Briefcase,
      accent: "from-blue-500/20 to-blue-600/5",
      border: "border-blue-500/20",
      iconColor: "text-blue-400",
      badgeColor: "bg-blue-500/10 text-blue-400",
      subtext: "Tracked active positions",
    },
    {
      id: "new",
      label: "New Openings",
      value: stats.newJobsCount,
      icon: Sparkles,
      accent: "from-emerald-500/20 to-emerald-600/5",
      border: "border-emerald-500/20",
      iconColor: "text-emerald-400",
      badgeColor: "bg-emerald-500/10 text-emerald-400",
      subtext: "Discovered in last 48h",
      highlight: true,
    },
    {
      id: "saved",
      label: "Saved / Bookmarked",
      value: stats.savedJobsCount,
      icon: Bookmark,
      accent: "from-amber-500/20 to-amber-600/5",
      border: "border-amber-500/20",
      iconColor: "text-amber-400",
      badgeColor: "bg-amber-500/10 text-amber-400",
      subtext: "Shortlisted roles",
    },
    {
      id: "sources",
      label: "Companies Monitored",
      value: stats.totalSources,
      icon: Building,
      accent: "from-purple-500/20 to-purple-600/5",
      border: "border-purple-500/20",
      iconColor: "text-purple-400",
      badgeColor: "bg-purple-500/10 text-purple-400",
      subtext: "Direct ATS & AI Scraped",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected = activeFilter === card.id;

        return (
          <button
            key={card.id}
            onClick={() => onSelectFilter(card.id)}
            className={`relative text-left p-4 sm:p-5 rounded-2xl transition-all overflow-hidden group ${
              isSelected
                ? "bg-[#131b2e] border-2 border-blue-500 shadow-lg shadow-blue-500/15 scale-[1.01]"
                : "glass-panel glass-panel-hover"
            }`}
          >
            {/* Ambient background glow */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${card.accent} opacity-60 group-hover:opacity-100 transition-opacity`}
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-400">
                  {card.label}
                </span>
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center bg-white/[0.04] border border-white/[0.08] ${card.iconColor}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {card.value.toLocaleString()}
                </span>
                {card.highlight && card.value > 0 && (
                  <span className="flex items-center text-[11px] font-semibold text-emerald-400">
                    <TrendingUp className="w-3 h-3 mr-0.5" />
                    Active
                  </span>
                )}
              </div>

              <p className="text-[11px] text-slate-400 mt-1 truncate">
                {card.subtext}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};
