"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Navbar } from "@/components/Navbar";
import { StatsOverview } from "@/components/StatsOverview";
import { JobFeed } from "@/components/JobFeed";
import { AddSourceModal } from "@/components/AddSourceModal";
import { SourcesManager } from "@/components/SourcesManager";
import { JobDrawer } from "@/components/JobDrawer";
import { Job, Source } from "@/lib/db/queries";

export default function DashboardPage() {
  // State
  const [jobs, setJobs] = useState<Job[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [stats, setStats] = useState({
    totalJobs: 0,
    newJobsCount: 0,
    savedJobsCount: 0,
    appliedJobsCount: 0,
    totalSources: 0,
    companies: [] as string[],
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [selectedCompany, setSelectedCompany] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals & Drawers
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSourcesModalOpen, setIsSourcesModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  // Fetch Stats & Sources
  const fetchMetadata = useCallback(async () => {
    try {
      const [statsRes, sourcesRes] = await Promise.all([
        fetch("/api/stats"),
        fetch("/api/sources"),
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats);
      }

      if (sourcesRes.ok) {
        const sourcesData = await sourcesRes.json();
        setSources(sourcesData.sources);
      }
    } catch (err) {
      console.error("Failed to load metadata:", err);
    }
  }, []);

  // Fetch Jobs based on filters
  const fetchJobs = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set("search", searchQuery);
      if (selectedCompany) params.set("company", selectedCompany);

      if (selectedFilter === "new") {
        params.set("newOnly", "true");
      } else if (selectedFilter === "remote") {
        params.set("remoteOnly", "true");
      } else if (selectedFilter === "saved") {
        params.set("userStatus", "saved");
      } else if (selectedFilter === "applied") {
        params.set("userStatus", "applied");
      }

      const res = await fetch(`/api/jobs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setJobs(data.jobs);
      }
    } catch (err) {
      console.error("Failed to load jobs:", err);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedCompany, selectedFilter]);

  // Initial load
  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchMetadata(), fetchJobs()]);
    setIsRefreshing(false);
  };

  const handleUpdateJobStatus = async (id: number, userStatus: Job["user_status"]) => {
    // Optimistic UI update
    setJobs((prev) =>
      prev
        .map((j) => (j.id === id ? { ...j, user_status: userStatus } : j))
        .filter((j) => (userStatus === "hidden" ? j.id !== id : true))
    );

    if (selectedJob && selectedJob.id === id) {
      setSelectedJob((prev) => (prev ? { ...prev, user_status: userStatus } : null));
    }

    try {
      await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_status: userStatus }),
      });
      fetchMetadata();
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e]">
      {/* Top Navigation */}
      <Navbar
        onOpenAddSource={() => setIsAddModalOpen(true)}
        onOpenManageSources={() => setIsSourcesModalOpen(true)}
        onRefreshAll={handleRefreshAll}
        isRefreshing={isRefreshing}
        totalSources={sources.length}
      />

      {/* Main Content Dashboard */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Metrics Cards */}
        <StatsOverview
          stats={stats}
          activeFilter={selectedFilter}
          onSelectFilter={(filter) => {
            setSelectedFilter(filter);
            if (filter === "sources") {
              setIsSourcesModalOpen(true);
            }
          }}
        />

        {/* Dynamic Job Feed */}
        <JobFeed
          jobs={jobs}
          companies={stats.companies}
          isLoading={isLoading}
          selectedFilter={selectedFilter}
          onFilterChange={setSelectedFilter}
          selectedCompany={selectedCompany}
          onCompanyChange={setSelectedCompany}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectJob={setSelectedJob}
          onUpdateStatus={handleUpdateJobStatus}
          onOpenAddSource={() => setIsAddModalOpen(true)}
        />
      </main>

      {/* Add Source Modal */}
      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSourceAdded={() => {
          fetchMetadata();
          fetchJobs();
        }}
      />

      {/* Manage Sources Modal */}
      <SourcesManager
        isOpen={isSourcesModalOpen}
        onClose={() => setIsSourcesModalOpen(false)}
        sources={sources}
        onRefreshList={() => {
          fetchMetadata();
          fetchJobs();
        }}
      />

      {/* Job Details Drawer */}
      <JobDrawer
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onUpdateStatus={handleUpdateJobStatus}
      />
    </div>
  );
}
