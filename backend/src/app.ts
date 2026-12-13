import cors from 'cors';
import Database from 'better-sqlite3';
import express, { Express } from 'express';
import { AuthController } from './controllers/authController';
import { errorMiddleware } from './middleware/errorMiddleware';
import { UserRepository } from './repositories/userRepository';
import { createAuthRoutes } from './routes/authRoutes';
import { AuthService } from './services/authService';

/**
 * Builds and configures the Express application with injected database dependency.
 */
export function createApp(db: Database.Database): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));

  app.use(errorMiddleware);
  return app;
}
