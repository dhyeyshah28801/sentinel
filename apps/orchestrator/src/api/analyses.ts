import { Router, Request, Response } from 'express';
import { listAnalyses, getAnalysis, listAnomalies, resolveAnomaly } from '../services/analysis-service.js';

export const analysesRouter = Router();

analysesRouter.get('/', async (_req: Request, res: Response) => {
  try {
    res.json(await listAnalyses());
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

analysesRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const a = await getAnalysis(req.params['id']);
    if (!a) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(a);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export const anomaliesRouter = Router();

anomaliesRouter.get('/', async (_req: Request, res: Response) => {
  try {
    res.json(await listAnomalies());
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

anomaliesRouter.patch('/:id/resolve', async (req: Request, res: Response) => {
  try {
    const a = await resolveAnomaly(req.params['id']);
    if (!a) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(a);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
