import { createSource, getSourceByUrl } from "../lib/db/queries";
import { syncSource } from "../lib/ingestion/sync-runner";

const SEED_SOURCES = [
  {
    url: "https://boards.greenhouse.io/figma",
    name: "Figma",
    ats: "greenhouse" as const,
  },
  {
    url: "https://jobs.lever.co/spotify",
    name: "Spotify",
    ats: "lever" as const,
  },
  {
    url: "https://jobs.ashbyhq.com/linear",
    name: "Linear",
    ats: "ashby" as const,
  },
];

async function seed() {
  console.log("🌱 Seeding initial company sources...");
  for (const s of SEED_SOURCES) {
    try {
      let source = getSourceByUrl(s.url);
      if (!source) {
        source = createSource(s.url, s.name, s.ats);
        console.log(`Created source: ${s.name} (${s.ats})`);
      }
      console.log(`Syncing ${s.name}...`);
      const syncResult = await syncSource(source.id);
      console.log(`Synced ${s.name}: ${syncResult.inserted} inserted, ${syncResult.total} total.`);
    } catch (err) {
      console.warn(`Seed notice for ${s.name}:`, err);
    }
  }
  console.log("✨ Seed completed!");
}

seed().catch(console.error);
