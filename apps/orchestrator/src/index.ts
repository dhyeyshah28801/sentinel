import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../../.env') });
import express from 'express';
import cors from 'cors';
import { apiRouter } from './api/router.js';
import { startScheduler } from './scheduler.js';

const PORT = Number(process.env.PORT ?? 3001);
const DASHBOARD_URL = process.env.DASHBOARD_URL ?? 'http://localhost:5173';

const app = express();

app.use(cors({ origin: DASHBOARD_URL }));
app.use(express.json());

app.use('/api/v1', apiRouter);

app.get('/', (_req, res) => {
  res.json({ service: 'sentinel-orchestrator', version: '1.0.0' });
});

app.listen(PORT, () => {
  console.log(`[orchestrator] Listening on port ${PORT}`);
  startScheduler();
});
