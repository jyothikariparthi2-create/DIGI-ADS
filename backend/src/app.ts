import { createRequire } from 'node:module';
import cors from 'cors';
import express from 'express';
import type { RequestHandler } from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { apiRouter } from './routes/index.js';

const require = createRequire(import.meta.url);
const helmet = require('helmet') as () => RequestHandler;

export const app = express();

app.use(helmet());
app.use(cors({
  origin: [
    env.CORS_ORIGIN,
    'https://frontend-psi-bay-ucpk6jq1xx.vercel.app',
  ],
}));
app.use(express.json({
  limit: '1mb',
  verify: (req, _res, body) => {
    (req as typeof req & { rawBody?: Buffer }).rawBody = Buffer.from(body);
  },
}));
app.use('/api/v1', apiRouter);
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});
app.use(errorHandler);

export default app;
