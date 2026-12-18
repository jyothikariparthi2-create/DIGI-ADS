import cors from 'cors';
import express from 'express';
import * as helmetModule from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { apiRouter } from './routes/index.js';

export const app = express();

app.use(helmetModule.default());
app.use(cors({ origin: env.CORS_ORIGIN }));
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
