import { db, batchJobs } from '@sentinel/db';
import { eq } from 'drizzle-orm';
import { JobConfig } from '@sentinel/shared';

export async function listJobs() {
  return db.select().from(batchJobs);
}

export async function getJob(id: string) {
  const [job] = await db.select().from(batchJobs).where(eq(batchJobs.id, id));
  return job ?? null;
}

export async function createJob(config: JobConfig) {
  const [job] = await db.insert(batchJobs).values(config).returning();
  return job;
}

export async function updateJob(id: string, config: Partial<JobConfig>) {
  const [job] = await db
    .update(batchJobs)
    .set({ ...config, updatedAt: new Date() })
    .where(eq(batchJobs.id, id))
    .returning();
  return job ?? null;
}

export async function deleteJob(id: string) {
  await db.delete(batchJobs).where(eq(batchJobs.id, id));
}
