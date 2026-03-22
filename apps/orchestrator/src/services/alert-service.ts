import { db, alertRules, stakeholders } from '@sentinel/db';
import { eq } from 'drizzle-orm';

export async function listStakeholders() {
  return db.select().from(stakeholders);
}

export async function createStakeholder(data: {
  name: string;
  email: string;
  slackHandle?: string;
  role?: string;
}) {
  const [s] = await db.insert(stakeholders).values(data).returning();
  return s;
}

export async function updateStakeholder(
  id: string,
  data: Partial<{ name: string; email: string; slackHandle: string; role: string }>,
) {
  const [s] = await db.update(stakeholders).set(data).where(eq(stakeholders.id, id)).returning();
  return s ?? null;
}

export async function deleteStakeholder(id: string) {
  await db.delete(stakeholders).where(eq(stakeholders.id, id));
}

export async function listAlertRules() {
  return db.select().from(alertRules);
}

export async function createAlertRule(data: {
  jobId: string;
  stakeholderId: string;
  minSeverity: string;
  channel: string;
}) {
  const [rule] = await db.insert(alertRules).values(data).returning();
  return rule;
}

export async function updateAlertRule(
  id: string,
  data: Partial<{ minSeverity: string; channel: string; enabled: boolean }>,
) {
  const [rule] = await db.update(alertRules).set(data).where(eq(alertRules.id, id)).returning();
  return rule ?? null;
}

export async function deleteAlertRule(id: string) {
  await db.delete(alertRules).where(eq(alertRules.id, id));
}
