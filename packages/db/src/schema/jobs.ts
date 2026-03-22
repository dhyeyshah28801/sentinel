import { pgTable, uuid, varchar, text, integer, boolean, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { logSources } from './log-sources.js';

export const batchJobs = pgTable('batch_jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  logSourceId: uuid('log_source_id').references(() => logSources.id),
  logPattern: varchar('log_pattern', { length: 500 }),
  scheduleCron: varchar('schedule_cron', { length: 100 }),
  expectedDurationMinutes: integer('expected_duration_minutes'),
  analysisIntervalMinutes: integer('analysis_interval_minutes').default(30),
  enabled: boolean('enabled').default(true),
  metadata: jsonb('metadata').default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export type BatchJobRow = typeof batchJobs.$inferSelect;
export type NewBatchJobRow = typeof batchJobs.$inferInsert;
