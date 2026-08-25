"use client";

import React, { useState } from "react";
import { Search, Filter, Sparkles, Building, Briefcase, Plus, X, Globe } from "lucide-react";
import { Job } from "@/lib/db/queries";
import { JobCard } from "./JobCard";

interface JobFeedProps {
  jobs: Job[];
  companies: string[];
  isLoading: boolean;
  selectedFilter: string;
  onFilterChange: (filter: string) => void;
  selectedCompany: string;
  onCompanyChange: (company: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSelectJob: (job: Job) => void;
  onUpdateStatus: (id: number, status: Job["user_status"]) => void;
  onOpenAddSource: () => void;
}

export const JobFeed: React.FC<JobFeedProps> = ({
  jobs,
  companies,
  isLoading,
  selectedFilter,
  onFilterChange,
  selectedCompany,
  onCompanyChange,
  searchQuery,
  onSearchChange,
  onSelectJob,
  onUpdateStatus,
  onOpenAddSource,
}) => {
  const filterTabs = [
    { id: "all", label: "All Roles", icon: Briefcase },
    { id: "new", label: "🔥 New Today", icon: Sparkles },
    { id: "remote", label: "🌐 Remote", icon: Globe },
    { id: "saved", label: "⭐️ Saved", icon: null },
    { id: "applied", label: "💼 Applied", icon: null },
  ];

  return (
    <section className="space-y-6">
      {/* Search & Filter Control Bar */}
      <div className="p-4 rounded-2xl glass-panel flex flex-col md:flex-row items-center gap-3 justify-between">
        {/* Search Input */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title, keywords, tech stack, location..."
            className="w-full pl-10 pr-9 py-2 text-sm rounded-xl bg-slate-900/80 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-2.5 p-0.5 rounded text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Company Dropdown & Filter Pills */}
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap justify-between md:justify-end">
          {companies.length > 0 && (
            <div className="relative">
              <select
                value={selectedCompany}
                onChange={(e) => onCompanyChange(e.target.value)}
                className="px-3 py-2 text-xs font-medium rounded-xl bg-slate-900/80 border border-white/10 text-slate-200 focus:outline-none focus:border-blue-500 transition-colors cursor-pointer"
              >
                <option value="">All Companies ({companies.length})</option>
                {companies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          <span className="text-xs text-slate-400 font-medium px-2">
            {jobs.length} {jobs.length === 1 ? "opening" : "openings"}
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {filterTabs.map((tab) => {
          const isActive = selectedFilter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onFilterChange(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/25 scale-[1.02]"
                  : "bg-white/[0.04] text-slate-400 hover:text-slate-200 hover:bg-white/[0.08] border border-white/[0.06]"
              }`}
            >
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Grid of Job Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-48 rounded-2xl glass-panel p-5 animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="h-4 bg-white/10 rounded w-1/3" />
                <div className="h-6 bg-white/10 rounded w-4/5" />
                <div className="h-3 bg-white/5 rounded w-1/2" />
              </div>
              <div className="h-8 bg-white/5 rounded-lg" />
            </div>
          ))}
        </div>
      ) : jobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onSelect={onSelectJob}
              onUpdateStatus={onUpdateStatus}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="text-center py-16 px-4 rounded-2xl glass-panel border border-white/10">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mx-auto mb-4">
            <Briefcase className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">No postings match your criteria</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mb-5">
            Try adjusting your search terms or add more company career portals to track.
          </p>
          <button
            onClick={onOpenAddSource}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Career Source</span>
          </button>
        </div>
      )}
    </section>
  );
};
