import dotenv from 'dotenv';
import { createApp } from './app';
import { createDatabase } from './config/database';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const DB_PATH = process.env.DB_PATH || './data/events.db';

const db = createDatabase(DB_PATH);
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
