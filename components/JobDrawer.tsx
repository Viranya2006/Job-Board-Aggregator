"use client";

import React from "react";
import {
  X,
  Building,
  MapPin,
  Calendar,
  DollarSign,
  ExternalLink,
  Bookmark,
  CheckCircle2,
  Share2,
} from "lucide-react";
import { Job } from "@/lib/db/queries";

interface JobDrawerProps {
  job: Job | null;
  onClose: () => void;
  onUpdateStatus: (id: number, status: Job["user_status"]) => void;
}

export const JobDrawer: React.FC<JobDrawerProps> = ({
  job,
  onClose,
  onUpdateStatus,
}) => {
  if (!job) return null;

  const isSaved = job.user_status === "saved";
  const isApplied = job.user_status === "applied";

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(job.url);
      alert("Job URL copied to clipboard!");
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-[#0d121f] border-l border-white/10 shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-6 border-b border-white/10 bg-slate-900/40 shrink-0">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-lg border border-blue-500/20 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5" />
                  {job.company_name}
                </span>

                {job.is_remote === 1 && (
                  <span className="px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20 text-[11px] font-medium">
                    Remote
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleShare}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                  title="Share link"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <h2 className="text-xl font-bold text-white tracking-tight leading-snug">
              {job.title}
            </h2>

            {/* Quick Metadata Bar */}
            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/[0.08] text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="truncate">{job.location}</span>
              </div>

              {job.salary ? (
                <div className="flex items-center gap-2 text-emerald-400 font-medium">
                  <DollarSign className="w-4 h-4 shrink-0" />
                  <span>{job.salary}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-slate-400">
                  <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>First tracked: {new Date(job.first_seen).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {job.description ? (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Job Description
                </h3>
                {job.description.includes("<") && job.description.includes(">") ? (
                  <div
                    className="prose prose-invert prose-sm max-w-none text-slate-300 [&>p]:mb-3 [&>ul]:list-disc [&>ul]:pl-5 [&>li]:mb-1 [&>h2]:text-base [&>h2]:font-bold [&>h2]:text-white [&>h3]:text-sm [&>h3]:font-semibold"
                    dangerouslySetInnerHTML={{ __html: job.description }}
                  />
                ) : (
                  <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {job.description}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-10 text-slate-500 text-sm">
                No embedded description provided by this career page. Click &quot;Apply on Company
                Site&quot; to read full requirements.
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-white/10 bg-slate-900/60 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onUpdateStatus(job.id, isSaved ? "default" : "saved")}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                  isSaved
                    ? "bg-amber-500/20 border-amber-500/40 text-amber-400"
                    : "bg-white/[0.04] border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? "fill-amber-400" : ""}`} />
                <span>{isSaved ? "Saved" : "Save"}</span>
              </button>

              <button
                onClick={() => onUpdateStatus(job.id, isApplied ? "default" : "applied")}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                  isApplied
                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                    : "bg-white/[0.04] border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isApplied ? "Applied" : "Mark Applied"}</span>
              </button>
            </div>

            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-600/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Apply on Company Site</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
