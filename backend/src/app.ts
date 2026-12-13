import cors from 'cors';
import Database from 'better-sqlite3';
import express, { Express } from 'express';
import { errorMiddleware } from './middleware/errorMiddleware';

/**
 * Builds and configures the Express application with injected database dependency.
 */
export function createApp(_db: Database.Database): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use(errorMiddleware);
  return app;
}
