"use client";

import React from "react";
import {
  MapPin,
  Building,
  Bookmark,
  CheckCircle2,
  EyeOff,
  ExternalLink,
  DollarSign,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { Job } from "@/lib/db/queries";

interface JobCardProps {
  job: Job;
  onSelect: (job: Job) => void;
  onUpdateStatus: (id: number, status: Job["user_status"]) => void;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  onSelect,
  onUpdateStatus,
}) => {
  // Check if job was first seen in the last 48 hours
  const isNew = (() => {
    const seenDate = new Date(job.first_seen);
    const now = new Date();
    return now.getTime() - seenDate.getTime() < 48 * 60 * 60 * 1000;
  })();

  const formatTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "Yesterday";
    return `${diffDays}d ago`;
  };

  const isSaved = job.user_status === "saved";
  const isApplied = job.user_status === "applied";

  return (
    <div className="relative group p-5 rounded-2xl glass-panel glass-panel-hover transition-all duration-200 flex flex-col justify-between">
      {/* Top Details & Badges */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-lg border border-blue-500/20 flex items-center gap-1">
              <Building className="w-3 h-3" />
              {job.company_name}
            </span>

            {isNew && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold tracking-wide uppercase">
                <Sparkles className="w-2.5 h-2.5" />
                NEW
              </span>
            )}

            {job.is_remote === 1 && (
              <span className="px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20 text-[10px] font-medium">
                🌐 Remote
              </span>
            )}

            {job.department && job.department !== "General" && (
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-white/5 text-[10px] font-medium">
                {job.department}
              </span>
            )}
          </div>

          <span className="text-[11px] text-slate-400 whitespace-nowrap">
            Seen {formatTimeAgo(job.first_seen)}
          </span>
        </div>

        {/* Title */}
        <h3
          onClick={() => onSelect(job)}
          className="text-base font-bold text-white group-hover:text-blue-400 transition-colors cursor-pointer leading-snug line-clamp-2 mt-1"
        >
          {job.title}
        </h3>

        {/* Location & Salary */}
        <div className="flex items-center gap-4 mt-3 text-xs text-slate-400 flex-wrap">
          <div className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate max-w-[200px]">{job.location}</span>
          </div>

          {job.salary && (
            <div className="flex items-center gap-1 text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
              <DollarSign className="w-3 h-3 shrink-0" />
              <span>{job.salary}</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Footer Actions */}
      <div className="mt-5 pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {/* Bookmark Button */}
          <button
            onClick={() => onUpdateStatus(job.id, isSaved ? "default" : "saved")}
            className={`p-1.5 rounded-lg border transition-colors ${
              isSaved
                ? "bg-amber-500/20 border-amber-500/40 text-amber-400"
                : "bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white hover:bg-white/[0.08]"
            }`}
            title={isSaved ? "Remove bookmark" : "Save job"}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? "fill-amber-400" : ""}`} />
          </button>

          {/* Mark Applied Button */}
          <button
            onClick={() => onUpdateStatus(job.id, isApplied ? "default" : "applied")}
            className={`p-1.5 rounded-lg border transition-colors ${
              isApplied
                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                : "bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white hover:bg-white/[0.08]"
            }`}
            title={isApplied ? "Mark unapplied" : "Mark as applied"}
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>

          {/* Hide Button */}
          <button
            onClick={() => onUpdateStatus(job.id, "hidden")}
            className="p-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            title="Hide this job"
          >
            <EyeOff className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onSelect(job)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors flex items-center gap-1"
          >
            <span>Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Apply</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
