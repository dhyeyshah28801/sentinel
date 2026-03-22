import { db, alertRules, stakeholders, anomalies as anomaliesTable, analysisResults, batchJobs } from '@sentinel/db';
import { eq, and } from 'drizzle-orm';
import { Severity, Anomaly } from '@sentinel/shared';
import { SEVERITY_ORDER } from '@sentinel/shared';
import { sendEmailAlert } from './email.js';
import { sendSlackAlert } from './slack.js';

const DASHBOARD_URL = process.env.DASHBOARD_URL ?? 'http://localhost:5173';

function severityMeetsThreshold(actual: Severity, minimum: Severity): boolean {
  return SEVERITY_ORDER[actual] >= SEVERITY_ORDER[minimum];
}

/** Dispatch alerts for a completed analysis */
export async function dispatchAlerts(
  jobId: string,
  analysisId: string,
): Promise<void> {
  const [analysis] = await db
    .select()
    .from(analysisResults)
    .where(eq(analysisResults.id, analysisId));

  if (!analysis) {
    console.warn(`[alerting] Analysis ${analysisId} not found`);
    return;
  }

  const severity = analysis.severity as Severity;
  if (severity === 'info') {
    console.info(`[alerting] Severity is info — no alerts sent`);
    return;
  }

  // Fetch job name
  const [job] = await db.select().from(batchJobs).where(eq(batchJobs.id, jobId));
  const jobName = job?.name ?? jobId;

  const jobAnomalies = await db
    .select()
    .from(anomaliesTable)
    .where(eq(anomaliesTable.analysisId, analysisId));

  const rules = await db
    .select({ rule: alertRules, stakeholder: stakeholders })
    .from(alertRules)
    .innerJoin(stakeholders, eq(alertRules.stakeholderId, stakeholders.id))
    .where(and(eq(alertRules.jobId, jobId), eq(alertRules.enabled, true)));

  console.info(`[alerting] Job "${jobName}" — severity=${severity}, rules=${rules.length}, anomalies=${jobAnomalies.length}`);

  if (rules.length === 0) {
    console.warn(`[alerting] No alert rules configured for job ${jobName} — add one in Settings → Alert Rules`);
    return;
  }

  const anomalyPayload: Anomaly[] = jobAnomalies.map((a) => ({
    type: a.type as Anomaly['type'],
    severity: a.severity as Severity,
    title: a.title,
    description: a.description,
    log_snippet: a.logSnippet ?? undefined,
  }));

  const dashboardUrl = `${DASHBOARD_URL}/jobs/${jobId}`;

  for (const { rule, stakeholder } of rules) {
    const minSeverity = rule.minSeverity as Severity;
    if (!severityMeetsThreshold(severity, minSeverity)) {
      console.info(`[alerting] Skipping ${stakeholder.email} — severity ${severity} below threshold ${minSeverity}`);
      continue;
    }

    const channel = rule.channel as 'email' | 'slack' | 'both';
    console.info(`[alerting] Notifying ${stakeholder.email} via ${channel}`);

    try {
      if (channel === 'email' || channel === 'both') {
        await sendEmailAlert({
          to: [stakeholder.email],
          jobName,
          severity,
          summary: analysis.summary,
          anomalies: anomalyPayload,
          recommendedAction: analysis.recommendedAction ?? undefined,
          dashboardUrl,
        });
        console.info(`[alerting] ✓ Email sent to ${stakeholder.email}`);
      }
      if (channel === 'slack' || channel === 'both') {
        await sendSlackAlert({
          jobName,
          severity,
          summary: analysis.summary,
          anomalies: anomalyPayload,
          recommendedAction: analysis.recommendedAction ?? undefined,
          dashboardUrl,
        });
        console.info(`[alerting] ✓ Slack sent`);
      }
    } catch (err) {
      console.error(`[alerting] ✗ Failed to notify ${stakeholder.email}:`, err);
    }
  }
}
