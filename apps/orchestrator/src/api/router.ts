import { Router } from 'express';
import { healthRouter } from './health.js';
import { jobsRouter } from './jobs.js';
import { analysesRouter, anomaliesRouter } from './analyses.js';
import { stakeholdersRouter, alertRulesRouter } from './stakeholders.js';
import { logSourcesRouter } from './log-sources.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/jobs', jobsRouter);
apiRouter.use('/analyses', analysesRouter);
apiRouter.use('/anomalies', anomaliesRouter);
apiRouter.use('/stakeholders', stakeholdersRouter);
apiRouter.use('/alert-rules', alertRulesRouter);
apiRouter.use('/log-sources', logSourcesRouter);
// Manual analysis trigger is on /jobs/:id/analyze (handled in jobs router)
