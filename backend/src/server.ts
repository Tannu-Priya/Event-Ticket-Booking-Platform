import dotenv from 'dotenv';
import { createApp } from './app';
import { createDatabase } from './config/database';
import { seedInitialData } from './config/seed';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const DB_PATH = process.env.DB_PATH || './data/events.db';

async function bootstrap(): Promise<void> {
  const db = createDatabase(DB_PATH);
  await seedInitialData(db);

  const app = createApp(db);
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
