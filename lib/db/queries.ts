import { getDb } from "./index";
import crypto from "crypto";

export interface Source {
  id: number;
  url: string;
  company_name: string;
  ats_type: "greenhouse" | "lever" | "ashby" | "workable" | "custom";
  status: "active" | "syncing" | "error";
  last_error: string | null;
  last_synced_at: string | null;
  job_count: number;
  added_at: string;
}

export interface Job {
  id: number;
  source_id: number;
  title: string;
  url: string;
  company_name: string;
  location: string;
  is_remote: number;
  department: string;
  salary: string | null;
  description: string | null;
  posted_date: string | null;
  first_seen: string;
  content_hash: string;
  user_status: "default" | "saved" | "applied" | "hidden";
  created_at: string;
}

export interface RawJobInput {
  title: string;
  url: string;
  location?: string;
  is_remote?: boolean;
  department?: string;
  salary?: string;
  description?: string;
  posted_date?: string;
}

export function computeJobHash(companyName: string, title: string, url: string): string {
  const normalized = `${companyName.toLowerCase().trim()}_${title.toLowerCase().trim()}_${url.toLowerCase().trim()}`;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

// ----------------- SOURCE QUERIES -----------------

export function getAllSources(): Source[] {
  const db = getDb();
  return db.prepare(`
    SELECT s.*, 
      (SELECT COUNT(*) FROM jobs WHERE source_id = s.id AND user_status != 'hidden') as job_count
    FROM sources s
    ORDER BY s.added_at DESC
  `).all() as Source[];
}

export function getSourceById(id: number): Source | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM sources WHERE id = ?").get(id) as Source | undefined;
}

export function getSourceByUrl(url: string): Source | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM sources WHERE url = ?").get(url) as Source | undefined;
}

export function createSource(
  url: string,
  companyName: string,
  atsType: Source["ats_type"]
): Source {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO sources (url, company_name, ats_type, status)
    VALUES (?, ?, ?, 'active')
  `);
  const result = stmt.run(url, companyName, atsType);
  return getSourceById(Number(result.lastInsertRowid))!;
}

export function updateSourceStatus(
  id: number,
  status: Source["status"],
  lastError: string | null = null
): void {
  const db = getDb();
  if (status === "active") {
    db.prepare(`
      UPDATE sources 
      SET status = ?, last_error = ?, last_synced_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(status, lastError, id);
  } else {
    db.prepare(`
      UPDATE sources 
      SET status = ?, last_error = ? 
      WHERE id = ?
    `).run(status, lastError, id);
  }
}

export function deleteSource(id: number): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM sources WHERE id = ?").run(id);
  return result.changes > 0;
}

// ----------------- JOB QUERIES & INGESTION -----------------

export function insertOrUpdateJobs(
  sourceId: number,
  companyName: string,
  rawJobs: RawJobInput[]
): { inserted: number; updated: number; total: number } {
  const db = getDb();
  let inserted = 0;
  let updated = 0;

  const checkStmt = db.prepare("SELECT id, content_hash FROM jobs WHERE url = ?");
  const insertStmt = db.prepare(`
    INSERT INTO jobs (
      source_id, title, url, company_name, location, is_remote, 
      department, salary, description, posted_date, content_hash
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateStmt = db.prepare(`
    UPDATE jobs
    SET title = ?, location = ?, is_remote = ?, department = ?, 
        salary = COALESCE(?, salary), description = COALESCE(?, description), 
        posted_date = COALESCE(?, posted_date), content_hash = ?
    WHERE id = ?
  `);

  const transaction = db.transaction((jobs: RawJobInput[]) => {
    for (const job of jobs) {
      if (!job.title || !job.url) continue;

      const hash = computeJobHash(companyName, job.title, job.url);
      const existing = checkStmt.get(job.url) as { id: number; content_hash: string } | undefined;

      if (!existing) {
        insertStmt.run(
          sourceId,
          job.title.trim(),
          job.url.trim(),
          companyName.trim(),
          job.location?.trim() || "Not Specified",
          job.is_remote ? 1 : 0,
          job.department?.trim() || "General",
          job.salary?.trim() || null,
          job.description?.trim() || null,
          job.posted_date?.trim() || null,
          hash
        );
        inserted++;
      } else if (existing.content_hash !== hash) {
        updateStmt.run(
          job.title.trim(),
          job.location?.trim() || "Not Specified",
          job.is_remote ? 1 : 0,
          job.department?.trim() || "General",
          job.salary?.trim() || null,
          job.description?.trim() || null,
          job.posted_date?.trim() || null,
          hash,
          existing.id
        );
        updated++;
      }
    }
  });

  transaction(rawJobs);

  return { inserted, updated, total: rawJobs.length };
}

export interface GetJobsOptions {
  search?: string;
  sourceId?: number;
  company?: string;
  remoteOnly?: boolean;
  newOnly?: boolean;
  userStatus?: "default" | "saved" | "applied" | "hidden";
  department?: string;
  limit?: number;
  offset?: number;
}

export function getJobs(options: GetJobsOptions = {}): { jobs: Job[]; total: number } {
  const db = getDb();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (options.userStatus) {
    conditions.push("user_status = ?");
    params.push(options.userStatus);
  } else {
    // Hide 'hidden' jobs by default
    conditions.push("user_status != 'hidden'");
  }

  if (options.search) {
    conditions.push("(title LIKE ? OR company_name LIKE ? OR department LIKE ? OR location LIKE ?)");
    const searchTerm = `%${options.search}%`;
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  if (options.sourceId) {
    conditions.push("source_id = ?");
    params.push(options.sourceId);
  }

  if (options.company) {
    conditions.push("company_name = ?");
    params.push(options.company);
  }

  if (options.department) {
    conditions.push("department = ?");
    params.push(options.department);
  }

  if (options.remoteOnly) {
    conditions.push("is_remote = 1");
  }

  if (options.newOnly) {
    // New if first seen within the last 48 hours
    conditions.push("datetime(first_seen) >= datetime('now', '-2 days')");
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countQuery = `SELECT COUNT(*) as total FROM jobs ${whereClause}`;
  const totalCount = (db.prepare(countQuery).get(...params) as { total: number }).total;

  const limit = options.limit || 50;
  const offset = options.offset || 0;

  const jobsQuery = `
    SELECT * FROM jobs 
    ${whereClause}
    ORDER BY first_seen DESC, id DESC
    LIMIT ? OFFSET ?
  `;
  const jobs = db.prepare(jobsQuery).all(...params, limit, offset) as Job[];

  return { jobs, total: totalCount };
}

export function updateJobUserStatus(
  id: number,
  userStatus: Job["user_status"]
): boolean {
  const db = getDb();
  const result = db.prepare("UPDATE jobs SET user_status = ? WHERE id = ?").run(userStatus, id);
  return result.changes > 0;
}

export function getStats(): {
  totalJobs: number;
  newJobsCount: number;
  savedJobsCount: number;
  appliedJobsCount: number;
  totalSources: number;
  companies: string[];
} {
  const db = getDb();

  const totalJobs = (
    db.prepare("SELECT COUNT(*) as c FROM jobs WHERE user_status != 'hidden'").get() as { c: number }
  ).c;

  const newJobsCount = (
    db.prepare(
      "SELECT COUNT(*) as c FROM jobs WHERE datetime(first_seen) >= datetime('now', '-2 days') AND user_status != 'hidden'"
    ).get() as { c: number }
  ).c;

  const savedJobsCount = (
    db.prepare("SELECT COUNT(*) as c FROM jobs WHERE user_status = 'saved'").get() as { c: number }
  ).c;

  const appliedJobsCount = (
    db.prepare("SELECT COUNT(*) as c FROM jobs WHERE user_status = 'applied'").get() as { c: number }
  ).c;

  const totalSources = (
    db.prepare("SELECT COUNT(*) as c FROM sources").get() as { c: number }
  ).c;

  const companies = (
    db.prepare("SELECT DISTINCT company_name FROM sources ORDER BY company_name ASC").all() as {
      company_name: string;
    }[]
  ).map((r) => r.company_name);

  return {
    totalJobs,
    newJobsCount,
    savedJobsCount,
    appliedJobsCount,
    totalSources,
    companies,
  };
}
