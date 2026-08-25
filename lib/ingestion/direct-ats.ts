import { RawJobInput } from "../db/queries";

export async function fetchGreenhouseJobs(boardToken: string): Promise<RawJobInput[]> {
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(boardToken)}/jobs?content=true`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Greenhouse API responded with status ${res.status}: ${res.statusText}`);
  }

  const data = await res.json();
  const jobs: RawJobInput[] = [];

  if (Array.isArray(data.jobs)) {
    for (const item of data.jobs) {
      const location = item.location?.name || "Not Specified";
      const isRemote =
        location.toLowerCase().includes("remote") ||
        item.title?.toLowerCase().includes("remote");

      const department =
        Array.isArray(item.departments) && item.departments.length > 0
          ? item.departments[0].name
          : "General";

      jobs.push({
        title: item.title,
        url: item.absolute_url,
        location,
        is_remote: isRemote,
        department,
        description: item.content || undefined,
        posted_date: item.updated_at || undefined,
      });
    }
  }

  return jobs;
}

export async function fetchLeverJobs(companyToken: string): Promise<RawJobInput[]> {
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(companyToken)}?mode=json`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Lever API responded with status ${res.status}: ${res.statusText}`);
  }

  const data = await res.json();
  const jobs: RawJobInput[] = [];

  if (Array.isArray(data)) {
    for (const item of data) {
      const location = item.categories?.location || "Not Specified";
      const isRemote =
        item.workplaceType === "remote" ||
        location.toLowerCase().includes("remote") ||
        item.text?.toLowerCase().includes("remote");

      const department = item.categories?.department || item.categories?.team || "General";
      const salary = item.salaryRange?.interval
        ? `${item.salaryRange.min || ""}-${item.salaryRange.max || ""} ${item.salaryRange.currency || "USD"}`.trim()
        : undefined;

      jobs.push({
        title: item.text,
        url: item.hostedUrl,
        location,
        is_remote: isRemote,
        department,
        salary,
        description: item.descriptionPlain || item.description || undefined,
        posted_date: item.createdAt ? new Date(item.createdAt).toISOString() : undefined,
      });
    }
  }

  return jobs;
}

export async function fetchAshbyJobs(companyToken: string): Promise<RawJobInput[]> {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(companyToken)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Ashby API responded with status ${res.status}: ${res.statusText}`);
  }

  const data = await res.json();
  const jobs: RawJobInput[] = [];

  if (Array.isArray(data.jobs)) {
    for (const item of data.jobs) {
      const location = item.location || item.locationName || "Not Specified";
      const isRemote =
        item.isRemote === true ||
        location.toLowerCase().includes("remote") ||
        item.title?.toLowerCase().includes("remote");

      const department = item.department || "General";

      jobs.push({
        title: item.title,
        url: item.jobUrl || item.applyUrl,
        location,
        is_remote: isRemote,
        department,
        description: item.descriptionPlain || item.description || undefined,
        posted_date: item.publishedAt || undefined,
      });
    }
  }

  return jobs;
}

export async function fetchWorkableJobs(companyToken: string): Promise<RawJobInput[]> {
  const url = `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(companyToken)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Workable API responded with status ${res.status}: ${res.statusText}`);
  }

  const data = await res.json();
  const jobs: RawJobInput[] = [];

  if (Array.isArray(data.jobs)) {
    for (const item of data.jobs) {
      const location = [item.city, item.country].filter(Boolean).join(", ") || "Not Specified";
      const isRemote =
        item.telecommuting === true ||
        location.toLowerCase().includes("remote") ||
        item.title?.toLowerCase().includes("remote");

      const department = item.department || "General";

      jobs.push({
        title: item.title,
        url: item.url || item.shortlink,
        location,
        is_remote: isRemote,
        department,
        description: item.description || undefined,
        posted_date: item.published_on || undefined,
      });
    }
  }

  return jobs;
}
