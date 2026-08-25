"use client";

import React, { useState, useEffect } from "react";
import { X, Globe, Sparkles, CheckCircle2, AlertCircle, Loader2, ArrowRight, Zap } from "lucide-react";

interface AddSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSourceAdded: () => void;
}

interface AtsDetection {
  type: "greenhouse" | "lever" | "ashby" | "workable" | "custom";
  companyToken: string;
  normalizedName: string;
}

const SAMPLE_SOURCES = [
  { name: "Figma", url: "https://boards.greenhouse.io/figma", type: "Greenhouse" },
  { name: "Spotify", url: "https://jobs.lever.co/spotify", type: "Lever" },
  { name: "Linear", url: "https://jobs.ashbyhq.com/linear", type: "Ashby" },
  { name: "OpenAI Careers", url: "https://openai.com/careers", type: "Custom" },
];

export const AddSourceModal: React.FC<AddSourceModalProps> = ({
  isOpen,
  onClose,
  onSourceAdded,
}) => {
  const [url, setUrl] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [detection, setDetection] = useState<AtsDetection | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [syncStatusText, setSyncStatusText] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Live ATS detection as user types
  useEffect(() => {
    if (!url || url.trim().length < 5) {
      setDetection(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsDetecting(true);
      try {
        const res = await fetch("/api/sources/detect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: url.trim() }),
        });
        const data = await res.json();
        if (data.detection) {
          setDetection(data.detection);
          if (!companyName && data.detection.normalizedName) {
            setCompanyName(data.detection.normalizedName);
          }
        }
      } catch (err) {
        console.error("Detect error:", err);
      } finally {
        setIsDetecting(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [url, companyName]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setError(null);
    setIsSubmitting(true);
    setSyncStatusText("Connecting to source & fetching postings...");

    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          company_name: companyName.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to add source");
      }

      onSourceAdded();
      handleClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
      setSyncStatusText("");
    }
  };

  const handleClose = () => {
    setUrl("");
    setCompanyName("");
    setDetection(null);
    setError(null);
    onClose();
  };

  const applySample = (sampleUrl: string, sampleName: string) => {
    setUrl(sampleUrl);
    setCompanyName(sampleName);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#0d121f] border border-white/10 p-6 shadow-2xl shadow-black/80 overflow-hidden">
        {/* Ambient top light */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-24 bg-gradient-to-b from-blue-500/15 to-transparent blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Add Career Page Source</h2>
              <p className="text-xs text-slate-400">Paste any company job portal or ATS URL</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick sample chips */}
        <div className="mt-4">
          <span className="text-[11px] font-medium text-slate-400 block mb-2">
            Try a popular example:
          </span>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_SOURCES.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => applySample(s.url, s.name)}
                className="px-2.5 py-1 text-xs rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition-colors flex items-center gap-1.5"
              >
                <span>{s.name}</span>
                <span className="text-[10px] text-blue-400 font-mono">({s.type})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Career Page / ATS URL <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="e.g. https://boards.greenhouse.io/figma or company.com/careers"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-900/90 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono"
              />
              {isDetecting && (
                <div className="absolute right-3 top-3 text-slate-400 animate-spin">
                  <Loader2 className="w-4 h-4" />
                </div>
              )}
            </div>
          </div>

          {/* Detection Preview Card */}
          {detection && (
            <div className="p-3 rounded-xl bg-slate-900/60 border border-white/10 text-xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-slate-400">Detected Ingestion Method:</span>
                {detection.type !== "custom" ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold uppercase tracking-wider text-[10px]">
                    <Zap className="w-3 h-3" />
                    Direct {detection.type} API
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 font-semibold text-[10px]">
                    <Sparkles className="w-3 h-3" />
                    Playwright + Groq AI
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {detection.type !== "custom"
                  ? "⚡ Super-fast direct JSON extraction (no browser overhead required)."
                  : "🤖 Custom portal: Headless Playwright will extract text and Groq LLaMA 3.3 will parse roles."}
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Company Name (Optional)
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Figma"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-900/90 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {syncStatusText && (
            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 flex items-center gap-2">
              <Loader2 className="w-4 h-4 shrink-0 animate-spin text-blue-400" />
              <span>{syncStatusText}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !url}
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Adding & Syncing...</span>
                </>
              ) : (
                <>
                  <span>Add & Sync Source</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
