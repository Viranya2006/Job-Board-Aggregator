import {
  getSourceById,
  updateSourceStatus,
  insertOrUpdateJobs,
  RawJobInput,
  getAllSources,
} from "../db/queries";
import { detectAts } from "./ats-detector";
import {
  fetchGreenhouseJobs,
  fetchLeverJobs,
  fetchAshbyJobs,
  fetchWorkableJobs,
} from "./direct-ats";
import { scrapeCustomCareerPage } from "./custom-scraper";

export interface SyncResult {
  sourceId: number;
  companyName: string;
  success: boolean;
  inserted: number;
  updated: number;
  total: number;
  error?: string;
}

export async function syncSource(sourceId: number): Promise<SyncResult> {
  const source = getSourceById(sourceId);
  if (!source) {
    throw new Error(`Source with ID ${sourceId} not found`);
  }

  updateSourceStatus(source.id, "syncing");

  try {
    const detection = detectAts(source.url);
    const token = detection.companyToken;
    let rawJobs: RawJobInput[] = [];

    switch (source.ats_type) {
      case "greenhouse":
        rawJobs = await fetchGreenhouseJobs(token);
        break;
      case "lever":
        rawJobs = await fetchLeverJobs(token);
        break;
      case "ashby":
        rawJobs = await fetchAshbyJobs(token);
        break;
      case "workable":
        rawJobs = await fetchWorkableJobs(token);
        break;
      case "custom":
      default:
        rawJobs = await scrapeCustomCareerPage(source.url);
        break;
    }

    const { inserted, updated, total } = insertOrUpdateJobs(
      source.id,
      source.company_name,
      rawJobs
    );

    updateSourceStatus(source.id, "active", null);

    return {
      sourceId: source.id,
      companyName: source.company_name,
      success: true,
      inserted,
      updated,
      total,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error(`Error syncing source ${source.id} (${source.company_name}):`, errorMessage);
    updateSourceStatus(source.id, "error", errorMessage);

    return {
      sourceId: source.id,
      companyName: source.company_name,
      success: false,
      inserted: 0,
      updated: 0,
      total: 0,
      error: errorMessage,
    };
  }
}

export async function syncAllSources(): Promise<SyncResult[]> {
  const sources = getAllSources();
  const results: SyncResult[] = [];

  for (const source of sources) {
    const result = await syncSource(source.id);
    results.push(result);
  }

  return results;
}
