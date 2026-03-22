import { Severity, Anomaly } from '@sentinel/shared';

const SEVERITY_EMOJI: Record<Severity, string> = {
  critical: ':red_circle:',
  warning: ':large_orange_circle:',
  info: ':large_green_circle:',
};

interface SlackAlertPayload {
  jobName: string;
  severity: Severity;
  summary: string;
  anomalies: Anomaly[];
  recommendedAction?: string;
  dashboardUrl?: string;
}

/** Send a Slack alert via incoming webhook */
export async function sendSlackAlert(payload: SlackAlertPayload): Promise<void> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn('[slack] SLACK_WEBHOOK_URL not set, skipping alert');
    return;
  }

  const { jobName, severity, summary, anomalies: issues, recommendedAction, dashboardUrl } = payload;
  const emoji = SEVERITY_EMOJI[severity];

  const blocks = [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${emoji} Sentinel Alert: ${jobName}` },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Severity:*\n${severity.toUpperCase()}` },
        { type: 'mrkdwn', text: `*Time:*\n${new Date().toLocaleString()}` },
      ],
    },
    {
      type: 'section',
      text: { type: 'mrkdwn', text: `*Summary:*\n${summary}` },
    },
  ];

  if (issues.length > 0) {
    const anomalyList = issues
      .slice(0, 5)
      .map((a) => `• *${a.title}* (${a.severity}): ${a.description}`)
      .join('\n');
    blocks.push({
      type: 'section',
      text: { type: 'mrkdwn', text: `*Anomalies:*\n${anomalyList}` },
    });
  }

  if (recommendedAction) {
    blocks.push({
      type: 'section',
      text: { type: 'mrkdwn', text: `*Recommended Action:*\n${recommendedAction}` },
    });
  }

  if (dashboardUrl) {
    blocks.push({
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: 'View Dashboard' },
          url: dashboardUrl,
          style: 'primary',
        },
      ],
    } as never);
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ blocks }),
  });

  if (!res.ok) {
    throw new Error(`Slack webhook failed: ${res.status} ${res.statusText}`);
  }
}
