import cron from "node-cron";
import { syncAllSources } from "../ingestion/sync-runner";

let isSchedulerRunning = false;

export function initScheduler() {
  if (isSchedulerRunning) {
    return;
  }

  // Default: Run every 4 hours (e.g., at 00:00, 04:00, 08:00, 12:00, 16:00, 20:00)
  const cronExpression = process.env.SYNC_CRON_EXPRESSION || "0 */4 * * *";

  console.log(`[Scheduler] Initializing automated job board sync (${cronExpression})...`);

  cron.schedule(cronExpression, async () => {
    console.log(`[Scheduler] Starting periodic sync of all sources at ${new Date().toISOString()}`);
    try {
      const results = await syncAllSources();
      console.log(`[Scheduler] Completed periodic sync for ${results.length} sources.`);
    } catch (err) {
      console.error("[Scheduler] Error during scheduled sync:", err);
    }
  });

  isSchedulerRunning = true;
}
