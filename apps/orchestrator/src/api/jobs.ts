import { Router, Request, Response } from 'express';
import { listJobs, getJob, createJob, updateJob, deleteJob } from '../services/job-service.js';
import { listAnalyses, listAnomalies } from '../services/analysis-service.js';
import { analyzeJob } from '../analyzer/index.js';

export const jobsRouter = Router();

jobsRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const jobs = await listJobs();
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

jobsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const job = await createJob(req.body);
    res.status(201).json(job);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

jobsRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const job = await getJob(req.params['id']);
    if (!job) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

jobsRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const job = await updateJob(req.params['id'], req.body);
    if (!job) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(job);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

jobsRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    await deleteJob(req.params['id']);
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

jobsRouter.get('/:id/analyses', async (req: Request, res: Response) => {
  try {
    const analyses = await listAnalyses(req.params['id']);
    res.json(analyses);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

jobsRouter.get('/:id/anomalies', async (req: Request, res: Response) => {
  try {
    const items = await listAnomalies(req.params['id']);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

jobsRouter.post('/:id/analyze', async (req: Request, res: Response) => {
  try {
    const result = await analyzeJob(req.params['id']);
    res.json({ message: 'Analysis complete', result });
  } catch (err) {
    console.error('[api] /analyze error:', err);
    res.status(500).json({ error: String(err) });
  }
});
