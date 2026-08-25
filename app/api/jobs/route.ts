import { NextResponse } from "next/server";
import { getJobs } from "@/lib/db/queries";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const search = searchParams.get("search") || undefined;
    const sourceId = searchParams.get("sourceId")
      ? parseInt(searchParams.get("sourceId")!, 10)
      : undefined;
    const company = searchParams.get("company") || undefined;
    const remoteOnly = searchParams.get("remoteOnly") === "true";
    const newOnly = searchParams.get("newOnly") === "true";
    const userStatus = (searchParams.get("userStatus") as
      | "default"
      | "saved"
      | "applied"
      | "hidden"
      | null) || undefined;
    const department = searchParams.get("department") || undefined;
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : 50;
    const offset = searchParams.get("offset") ? parseInt(searchParams.get("offset")!, 10) : 0;

    const { jobs, total } = getJobs({
      search,
      sourceId,
      company,
      remoteOnly,
      newOnly,
      userStatus,
      department,
      limit,
      offset,
    });

    return NextResponse.json({ jobs, total, limit, offset });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch jobs";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
