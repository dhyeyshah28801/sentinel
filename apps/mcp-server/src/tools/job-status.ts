import { db, batchJobs, analysisResults, anomalies } from '@sentinel/db';
import { eq, and, gte, desc } from 'drizzle-orm';

export interface JobStatusResult {
  jobName: string;
  lastRun: string | null;
  status: string;
  lastAnalysisSeverity: string | null;
  anomalyCount24h: number;
}

/** Retrieve the current status of a batch job */
export async function getBatchJobStatus(jobId: string): Promise<JobStatusResult> {
  const [job] = await db.select().from(batchJobs).where(eq(batchJobs.id, jobId));
  if (!job) throw new Error(`Batch job not found: ${jobId}`);

  const [lastAnalysis] = await db
    .select()
    .from(analysisResults)
    .where(eq(analysisResults.jobId, jobId))
    .orderBy(desc(analysisResults.createdAt))
    .limit(1);

  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recent = await db
    .select()
    .from(anomalies)
    .where(and(eq(anomalies.jobId, jobId), gte(anomalies.createdAt, new Date(cutoff))));

  return {
    jobName: job.name,
    lastRun: lastAnalysis?.createdAt?.toISOString() ?? null,
    status: job.enabled ? 'active' : 'disabled',
    lastAnalysisSeverity: lastAnalysis?.severity ?? null,
    anomalyCount24h: recent.length,
  };
}
