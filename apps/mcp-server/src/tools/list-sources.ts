import { db, logSources } from '@sentinel/db';
import { eq } from 'drizzle-orm';

/** List all enabled log sources */
export async function listSources() {
  return db.select().from(logSources).where(eq(logSources.enabled, true));
}
