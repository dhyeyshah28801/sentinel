import { pgTable, uuid, varchar, boolean, timestamp } from 'drizzle-orm/pg-core';
import { batchJobs } from './jobs.js';
import { stakeholders } from './stakeholders.js';

export const alertRules = pgTable('alert_rules', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').references(() => batchJobs.id, { onDelete: 'cascade' }),
  stakeholderId: uuid('stakeholder_id').references(() => stakeholders.id, { onDelete: 'cascade' }),
  minSeverity: varchar('min_severity', { length: 20 }).notNull(),
  channel: varchar('channel', { length: 50 }).notNull(),
  enabled: boolean('enabled').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export type AlertRuleRow = typeof alertRules.$inferSelect;
export type NewAlertRuleRow = typeof alertRules.$inferInsert;
