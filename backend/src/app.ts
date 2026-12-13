import cors from 'cors';
import Database from 'better-sqlite3';
import express, { Express } from 'express';
import { AuthController } from './controllers/authController';
import { EventController } from './controllers/eventController';
import { errorMiddleware } from './middleware/errorMiddleware';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { createAuthRoutes } from './routes/authRoutes';
import { createEventRoutes } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';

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

  const eventRepository = new EventRepository(db);
  const eventService = new EventService(eventRepository);
  const eventController = new EventController(eventService);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/events', createEventRoutes(eventController));

  app.use(errorMiddleware);
  return app;
}
