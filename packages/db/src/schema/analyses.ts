import { pgTable, uuid, varchar, text, jsonb, integer, timestamp } from 'drizzle-orm/pg-core';
import { batchJobs } from './jobs.js';

export const analysisResults = pgTable('analysis_results', {
  id: uuid('id').primaryKey().defaultRandom(),
  jobId: uuid('job_id').references(() => batchJobs.id, { onDelete: 'cascade' }),
  severity: varchar('severity', { length: 20 }).notNull(),
  summary: text('summary').notNull(),
  recommendedAction: text('recommended_action'),
  rawPrompt: text('raw_prompt'),
  rawResponse: jsonb('raw_response'),
  logWindowStart: timestamp('log_window_start', { withTimezone: true }),
  logWindowEnd: timestamp('log_window_end', { withTimezone: true }),
  tokenUsage: jsonb('token_usage'),
  durationMs: integer('duration_ms'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export type AnalysisResultRow = typeof analysisResults.$inferSelect;
export type NewAnalysisResultRow = typeof analysisResults.$inferInsert;
