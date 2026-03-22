import { db, analysisResults, anomalies } from '@sentinel/db';
import { eq, desc } from 'drizzle-orm';

export async function listAnalyses(jobId?: string) {
  const query = db.select().from(analysisResults).orderBy(desc(analysisResults.createdAt));
  if (jobId) {
    return query.where(eq(analysisResults.jobId, jobId));
  }
  return query;
}

export async function getAnalysis(id: string) {
  const [analysis] = await db
    .select()
    .from(analysisResults)
    .where(eq(analysisResults.id, id));
  return analysis ?? null;
}

export async function listAnomalies(jobId?: string) {
  const query = db.select().from(anomalies).orderBy(desc(anomalies.createdAt));
  if (jobId) {
    return query.where(eq(anomalies.jobId, jobId));
  }
  return query;
}

export async function resolveAnomaly(id: string) {
  const [updated] = await db
    .update(anomalies)
    .set({ resolved: true, resolvedAt: new Date() })
    .where(eq(anomalies.id, id))
    .returning();
  return updated ?? null;
}
