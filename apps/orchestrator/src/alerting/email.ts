import { Resend } from 'resend';
import { Severity, Anomaly } from '@sentinel/shared';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Lazy — initialized on first use so dotenv has time to load
let _resend: Resend | null = null;
function getResend(): Resend {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY);
  return _resend;
}
const FROM = () => process.env.ALERT_FROM_EMAIL ?? 'sentinel@yourdomain.com';

function loadTemplate(name: string): string {
  const templatePath = path.join(__dirname, 'templates', `${name}.html`);
  return readFileSync(templatePath, 'utf-8');
}

function renderTemplate(
  template: string,
  vars: Record<string, string>,
): string {
  return Object.entries(vars).reduce(
    (html, [key, value]) => html.replaceAll(`{{${key}}}`, value),
    template,
  );
}

function formatAnomaliesList(anomalies: Anomaly[]): string {
  if (anomalies.length === 0) return '<p style="color:#6b7280">No specific anomalies detected.</p>';
  return anomalies
    .map(
      (a) => `
      <div style="margin-bottom:16px;padding:12px;border-left:3px solid #f97316;background:#fff7ed">
        <strong style="color:#c2410c">${a.title}</strong>
        <span style="font-size:12px;margin-left:8px;background:#fed7aa;padding:2px 6px;border-radius:4px">${a.severity}</span>
        <p style="margin:8px 0;color:#374151">${a.description}</p>
        ${a.log_snippet ? `<pre style="font-size:12px;background:#f3f4f6;padding:8px;border-radius:4px;overflow:auto">${a.log_snippet}</pre>` : ''}
      </div>`,
    )
    .join('');
}

export interface EmailAlertPayload {
  to: string[];
  jobName: string;
  severity: Severity;
  summary: string;
  anomalies: Anomaly[];
  recommendedAction?: string;
  dashboardUrl?: string;
}

/** Send an alert email via Resend */
export async function sendEmailAlert(payload: EmailAlertPayload): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('[email] RESEND_API_KEY not set, skipping alert');
    return;
  }

  const { to, jobName, severity, summary, anomalies: issues, recommendedAction, dashboardUrl } = payload;
  const templateName = severity === 'critical' ? 'critical' : severity === 'warning' ? 'warning' : 'critical';
  const template = loadTemplate(templateName);

  const SEVERITY_COLOR: Record<Severity, string> = {
    critical: '#dc2626',
    warning: '#ea580c',
    info: '#16a34a',
  };

  const html = renderTemplate(template, {
    JOB_NAME: jobName,
    SEVERITY: severity.toUpperCase(),
    SEVERITY_COLOR: SEVERITY_COLOR[severity],
    TIMESTAMP: new Date().toLocaleString(),
    SUMMARY: summary,
    ANOMALIES_LIST: formatAnomaliesList(issues),
    RECOMMENDED_ACTION: recommendedAction ?? 'No specific action recommended.',
    DASHBOARD_URL: dashboardUrl ?? '#',
  });

  await getResend().emails.send({
    from: FROM(),
    to,
    subject: `[Sentinel] ${severity.toUpperCase()} — ${jobName}`,
    html,
  });
}
