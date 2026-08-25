import { NextResponse } from "next/server";
import { getAllSources, createSource, getSourceByUrl } from "@/lib/db/queries";
import { detectAts } from "@/lib/ingestion/ats-detector";
import { syncSource } from "@/lib/ingestion/sync-runner";
import { initScheduler } from "@/lib/scheduler/cron";

// Initialize the scheduler on first request
initScheduler();

export async function GET() {
  try {
    const sources = getAllSources();
    return NextResponse.json({ sources });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch sources";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { url, company_name } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "A valid URL is required" }, { status: 400 });
    }

    const trimmedUrl = url.trim();
    const existing = getSourceByUrl(trimmedUrl);
    if (existing) {
      return NextResponse.json(
        { error: `This source is already added as '${existing.company_name}'` },
        { status: 409 }
      );
    }

    // Detect ATS
    const detection = detectAts(trimmedUrl);
    const finalCompanyName =
      company_name && typeof company_name === "string" && company_name.trim().length > 0
        ? company_name.trim()
        : detection.normalizedName;

    // Create source in DB
    const newSource = createSource(trimmedUrl, finalCompanyName, detection.type);

    // Run immediate sync in the background so the user gets jobs right away
    let syncResult = null;
    try {
      syncResult = await syncSource(newSource.id);
    } catch (syncErr) {
      console.warn("Initial sync error on add source:", syncErr);
    }

    return NextResponse.json(
      {
        source: newSource,
        syncResult,
        detection,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create source";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
