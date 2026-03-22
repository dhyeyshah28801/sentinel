import { Severity } from './analysis.js';

export type AlertChannel = 'email' | 'slack' | 'both';
export type StakeholderRole = 'on-call' | 'team-lead' | 'manager';

/** A person who receives alerts */
export interface Stakeholder {
  id: string;
  name: string;
  email: string;
  slackHandle?: string;
  role?: StakeholderRole;
  createdAt: string;
}

/** A rule mapping a job+stakeholder to an alert channel */
export interface AlertRule {
  id: string;
  jobId: string;
  stakeholderId: string;
  minSeverity: Severity;
  channel: AlertChannel;
  enabled: boolean;
  createdAt: string;
}
