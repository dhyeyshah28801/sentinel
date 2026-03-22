import cron from 'node-cron';
import { db, batchJobs, analysisResults } from '@sentinel/db';
import { eq, desc } from 'drizzle-orm';
import { analyzeJob } from './analyzer/index.js';

// Minimum gap between any two AI calls regardless of job interval (guards against
// free-tier rate limits). Defaults to 2 minutes, configurable via env.
const MIN_GAP_BETWEEN_CALLS_MS =
  Number(process.env.MIN_ANALYSIS_GAP_MINUTES ?? 2) * 60 * 1000;

// Tracks when the last AI call was made across all jobs
let lastGlobalCallAt = 0;

// Per-job in-flight guard so two ticks can't run the same job simultaneously
const inFlight = new Set<string>();

/** Check all enabled jobs and trigger analysis for those whose interval has elapsed */
async function runSchedulerTick(): Promise<void> {
  const jobs = await db.select().from(batchJobs).where(eq(batchJobs.enabled, true));

  for (const job of jobs) {
    if (inFlight.has(job.id)) continue;

    const intervalMs = (job.analysisIntervalMinutes ?? 30) * 60 * 1000;

    const [lastAnalysis] = await db
      .select()
      .from(analysisResults)
      .where(eq(analysisResults.jobId, job.id))
      .orderBy(desc(analysisResults.createdAt))
      .limit(1);

    const lastRun = lastAnalysis?.createdAt?.getTime() ?? 0;
    const isDue = Date.now() >= lastRun + intervalMs;

    // Also enforce the global minimum gap between AI calls
    const globalGapOk = Date.now() >= lastGlobalCallAt + MIN_GAP_BETWEEN_CALLS_MS;

    if (isDue && globalGapOk) {
      inFlight.add(job.id);
      lastGlobalCallAt = Date.now();
      console.info(`[scheduler] Triggering analysis for job: ${job.name}`);

      analyzeJob(job.id)
        .catch((err) => {
          console.error(`[scheduler] Analysis failed for ${job.name}:`, err);
        })
        .finally(() => {
          inFlight.delete(job.id);
        });
    } else if (isDue && !globalGapOk) {
      const waitSec = Math.ceil((lastGlobalCallAt + MIN_GAP_BETWEEN_CALLS_MS - Date.now()) / 1000);
      console.info(`[scheduler] ${job.name} is due but rate-limit gap not met — will retry in ~${waitSec}s`);
    }
  }
}

/** Start the cron scheduler — ticks every minute */
export function startScheduler(): void {
  const gapMin = MIN_GAP_BETWEEN_CALLS_MS / 60_000;
  console.info(`[scheduler] Starting — tick every minute, min gap between AI calls: ${gapMin}min`);
  cron.schedule('* * * * *', () => {
    runSchedulerTick().catch((err) => {
      console.error('[scheduler] Tick error:', err);
    });
  });
}
