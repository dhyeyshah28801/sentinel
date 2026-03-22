import { db, batchJobs, analysisResults, anomalies, logSources } from '@sentinel/db';
import { eq } from 'drizzle-orm';
import { buildAnalysisPrompt } from './prompt.js';
import { analyzeWithClaude } from './claude-client.js';
import { dispatchAlerts } from '../alerting/index.js';

const MCP_SERVER_URL = process.env.MCP_SERVER_URL ?? 'http://localhost:3002';
const MAX_LOG_LINES = Number(process.env.MAX_LOG_LINES_PER_ANALYSIS ?? 500);

/** Fetch logs from the MCP server REST API */
async function fetchLogsFromMcp(
  sourceId: string,
  startTime: string,
  endTime: string,
): Promise<string> {
  const res = await fetch(`${MCP_SERVER_URL}/api/fetch-logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source_id: sourceId, start_time: startTime, end_time: endTime, limit: MAX_LOG_LINES }),
  });

  if (!res.ok) {
    throw new Error(`MCP server error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json() as { logs: Array<{ timestamp: string; level: string; message: string }> };
  return data.logs.map((e) => `[${e.timestamp}] [${e.level.padEnd(5)}] ${e.message}`).join('\n');
}

/** Run a full analysis cycle for a single batch job */
export async function analyzeJob(jobId: string): Promise<void> {
  const [job] = await db.select().from(batchJobs).where(eq(batchJobs.id, jobId));
  if (!job || !job.enabled) return;

  const now = new Date();
  const windowMinutes = job.analysisIntervalMinutes ?? 30;
  const startTime = new Date(now.getTime() - windowMinutes * 60 * 1000).toISOString();
  const endTime = now.toISOString();

  // Determine log source — fall back to mock if none configured
  let sourceId = job.logSourceId;
  if (!sourceId) {
    const [mockSource] = await db
      .select()
      .from(logSources)
      .where(eq(logSources.type, 'mock'))
      .limit(1);
    if (!mockSource) {
      console.warn(`[analyzer] No log source for job ${job.name}, skipping`);
      return;
    }
    sourceId = mockSource.id;
  }

  let logsText: string;
  logsText = await fetchLogsFromMcp(sourceId, startTime, endTime);

  if (!logsText.trim()) {
    console.info(`[analyzer] No logs found for job ${job.name} in window`);
    return;
  }

  const prompt = buildAnalysisPrompt(
    job.name,
    job.description ?? 'No description provided',
    job.expectedDurationMinutes ?? 30,
    logsText,
  );

  const result = await analyzeWithClaude(prompt);

  const { response, inputTokens, outputTokens, durationMs } = result;

  // Persist analysis result
  const [savedAnalysis] = await db
    .insert(analysisResults)
    .values({
      jobId: job.id,
      severity: response.severity,
      summary: response.summary,
      recommendedAction: response.recommended_action,
      rawPrompt: prompt,
      rawResponse: response as unknown as Record<string, unknown>,
      logWindowStart: new Date(startTime),
      logWindowEnd: new Date(endTime),
      tokenUsage: { inputTokens, outputTokens },
      durationMs,
    })
    .returning();

  // Persist individual anomalies
  if (response.anomalies.length > 0) {
    await db.insert(anomalies).values(
      response.anomalies.map((a) => ({
        analysisId: savedAnalysis.id,
        jobId: job.id,
        type: a.type,
        severity: a.severity,
        title: a.title,
        description: a.description,
        logSnippet: a.log_snippet,
      })),
    );
  }

  console.info(
    `[analyzer] Job "${job.name}" — ${response.severity.toUpperCase()} — ${response.anomalies.length} anomalies`,
  );

  // Dispatch alerts (non-blocking)
  dispatchAlerts(job.id, savedAnalysis.id).catch((err) => {
    console.error(`[analyzer] Alert dispatch failed for job ${job.name}:`, err);
  });
}
