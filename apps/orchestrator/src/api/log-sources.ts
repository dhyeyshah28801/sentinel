import { Router, Request, Response } from 'express';
import { db, logSources } from '@sentinel/db';
import { eq } from 'drizzle-orm';

export const logSourcesRouter = Router();

logSourcesRouter.get('/', async (_req, res: Response) => {
  try { res.json(await db.select().from(logSources)); }
  catch (err) { res.status(500).json({ error: String(err) }); }
});

logSourcesRouter.post('/', async (req: Request, res: Response) => {
  try {
    const [source] = await db.insert(logSources).values(req.body).returning();
    res.status(201).json(source);
  } catch (err) { res.status(500).json({ error: String(err) }); }
});

logSourcesRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const [source] = await db
      .update(logSources)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(logSources.id, req.params['id']))
      .returning();
    if (!source) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(source);
  } catch (err) { res.status(500).json({ error: String(err) }); }
});

logSourcesRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    await db.delete(logSources).where(eq(logSources.id, req.params['id']));
    res.status(204).send();
  } catch (err) { res.status(500).json({ error: String(err) }); }
});
