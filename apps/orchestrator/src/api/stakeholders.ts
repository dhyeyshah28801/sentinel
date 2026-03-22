import { Router, Request, Response } from 'express';
import {
  listStakeholders, createStakeholder, updateStakeholder, deleteStakeholder,
  listAlertRules, createAlertRule, updateAlertRule, deleteAlertRule,
} from '../services/alert-service.js';

export const stakeholdersRouter = Router();

stakeholdersRouter.get('/', async (_req, res: Response) => {
  try { res.json(await listStakeholders()); }
  catch (err) { res.status(500).json({ error: String(err) }); }
});

stakeholdersRouter.post('/', async (req: Request, res: Response) => {
  try { res.status(201).json(await createStakeholder(req.body)); }
  catch (err) { res.status(500).json({ error: String(err) }); }
});

stakeholdersRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const s = await updateStakeholder(req.params['id'], req.body);
    if (!s) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(s);
  } catch (err) { res.status(500).json({ error: String(err) }); }
});

stakeholdersRouter.delete('/:id', async (req: Request, res: Response) => {
  try { await deleteStakeholder(req.params['id']); res.status(204).send(); }
  catch (err) { res.status(500).json({ error: String(err) }); }
});

export const alertRulesRouter = Router();

alertRulesRouter.get('/', async (_req, res: Response) => {
  try { res.json(await listAlertRules()); }
  catch (err) { res.status(500).json({ error: String(err) }); }
});

alertRulesRouter.post('/', async (req: Request, res: Response) => {
  try { res.status(201).json(await createAlertRule(req.body)); }
  catch (err) { res.status(500).json({ error: String(err) }); }
});

alertRulesRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const r = await updateAlertRule(req.params['id'], req.body);
    if (!r) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(r);
  } catch (err) { res.status(500).json({ error: String(err) }); }
});

alertRulesRouter.delete('/:id', async (req: Request, res: Response) => {
  try { await deleteAlertRule(req.params['id']); res.status(204).send(); }
  catch (err) { res.status(500).json({ error: String(err) }); }
});
