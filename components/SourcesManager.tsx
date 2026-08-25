"use client";

import React, { useState } from "react";
import { X, RefreshCw, Trash2, Globe, ExternalLink, AlertCircle, CheckCircle2, Building2 } from "lucide-react";
import { Source } from "@/lib/db/queries";

interface SourcesManagerProps {
  isOpen: boolean;
  onClose: () => void;
  sources: Source[];
  onRefreshList: () => void;
}

export const SourcesManager: React.FC<SourcesManagerProps> = ({
  isOpen,
  onClose,
  sources,
  onRefreshList,
}) => {
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ id: number; message: string; type: "success" | "error" } | null>(null);

  if (!isOpen) return null;

  const handleSync = async (sourceId: number) => {
    setSyncingId(sourceId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/sources/${sourceId}/sync`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to sync source");
      }

      const count = data.result?.inserted ?? 0;
      setFeedback({
        id: sourceId,
        message: `Synced successfully! Found ${count} new listings.`,
        type: "success",
      });
      onRefreshList();
    } catch (err: unknown) {
      setFeedback({
        id: sourceId,
        message: err instanceof Error ? err.message : "Sync failed",
        type: "error",
      });
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = async (sourceId: number) => {
    if (!confirm("Are you sure you want to remove this source and all its scraped jobs?")) {
      return;
    }
    setDeletingId(sourceId);
    try {
      const res = await fetch(`/api/sources/${sourceId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Failed to delete source");
      }
      onRefreshList();
    } catch (err) {
      console.error(err);
      alert("Error deleting source");
    } finally {
      setDeletingId(null);
    }
  };

  const getAtsBadge = (type: Source["ats_type"]) => {
    switch (type) {
      case "greenhouse":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">GREENHOUSE</span>;
      case "lever":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">LEVER</span>;
      case "ashby":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/10 text-violet-400 border border-violet-500/20">ASHBY</span>;
      case "workable":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20">WORKABLE</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">AI SCRAPER</span>;
    }
  };

  const formatTimeAgo = (dateStr: string | null) => {
    if (!dateStr) return "Never synced";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMins = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[#0d121f] border border-white/10 p-6 shadow-2xl shadow-black/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Tracked Career Sources</h2>
              <p className="text-xs text-slate-400">
                {sources.length} active company portals monitored
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sources List */}
        <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
          {sources.length === 0 ? (
            <div className="text-center py-12">
              <Globe className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-300">No sources tracked yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Click "Add Source" in the top bar to start tracking career boards.
              </p>
            </div>
          ) : (
            sources.map((source) => {
              const isSyncing = syncingId === source.id;
              const isDeleting = deletingId === source.id;

              return (
                <div
                  key={source.id}
                  className="p-4 rounded-xl bg-slate-900/70 border border-white/[0.08] hover:border-white/20 transition-all flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="text-sm font-semibold text-white truncate">
                          {source.company_name}
                        </h3>
                        {getAtsBadge(source.ats_type)}
                        <span className="text-[11px] text-slate-400">
                          • {source.job_count} {source.job_count === 1 ? "job" : "jobs"}
                        </span>
                      </div>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-slate-400 hover:text-blue-400 flex items-center gap-1 truncate max-w-md"
                      >
                        <span className="truncate">{source.url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleSync(source.id)}
                        disabled={isSyncing || isDeleting}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 transition-colors disabled:opacity-50"
                        title="Sync now"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                        <span>{isSyncing ? "Syncing..." : "Sync Now"}</span>
                      </button>

                      <button
                        onClick={() => handleDelete(source.id)}
                        disabled={isSyncing || isDeleting}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                        title="Delete source"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Sync Status & Timestamps */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-white/[0.04]">
                    <span>Last synced: {formatTimeAgo(source.last_synced_at)}</span>
                    {source.last_error && (
                      <span className="text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Error during sync
                      </span>
                    )}
                  </div>

                  {/* Feedback Banner */}
                  {feedback && feedback.id === source.id && (
                    <div
                      className={`text-xs p-2 rounded-lg flex items-center gap-1.5 ${
                        feedback.type === "success"
                          ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                          : "bg-red-500/10 text-red-300 border border-red-500/20"
                      }`}
                    >
                      {feedback.type === "success" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400" />
                      )}
                      <span>{feedback.message}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-white/10 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
