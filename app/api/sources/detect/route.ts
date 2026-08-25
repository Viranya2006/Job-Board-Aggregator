import { NextResponse } from "next/server";
import { detectAts } from "@/lib/ingestion/ats-detector";

export async function POST(req: Request) {
  try {
    const { url } = await req.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const detection = detectAts(url.trim());
    return NextResponse.json({ detection });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Detection failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
