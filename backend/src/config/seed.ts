import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import { EventRepository } from '../repositories/eventRepository';
import { UserRepository } from '../repositories/userRepository';

/**
 * Seeds initial demo accounts and upcoming sample events when the database is empty.
 */
export async function seedInitialData(db: Database.Database): Promise<void> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  const adminEmail = 'admin@eventhub.com';
  if (!userRepo.findByEmail(adminEmail)) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    userRepo.create('EventHub Admin', adminEmail, adminHash, 'admin');
  }

  const demoUserEmail = 'user@eventhub.com';
  if (!userRepo.findByEmail(demoUserEmail)) {
    const userHash = await bcrypt.hash('User@123', 10);
    userRepo.create('Alex Rivera', demoUserEmail, userHash, 'user');
  }

  if (eventRepo.findAll().length === 0) {
    const daysFromNow = (days: number, hour = 19) => {
      const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      date.setUTCHours(hour, 0, 0, 0);
      return date.toISOString();
    };

    const sampleEvents = [
      {
        eventCode: 'CON-2026-01',
        name: 'Neon Skyline Synthwave Night',
        venue: 'Grand Arena, Mumbai',
        category: 'concert',
        dateTime: daysFromNow(7, 20),
        ticketPrice: 45,
        seatsAvailable: 120,
      },
      {
        eventCode: 'TECH-2026-02',
        name: 'Full-Stack & Craftsmanship Summit',
        venue: 'Incubyte Convention Hall, Bengaluru',
        category: 'conference',
        dateTime: daysFromNow(14, 10),
        ticketPrice: 99,
        seatsAvailable: 200,
      },
      {
        eventCode: 'SPT-2026-03',
        name: 'Champions Night Derby',
        venue: 'National Sports Complex, Delhi',
        category: 'sports',
        dateTime: daysFromNow(21, 18),
        ticketPrice: 65,
        seatsAvailable: 350,
      },
      {
        eventCode: 'THR-2026-04',
        name: 'The Midnight Orchestra & Play',
        venue: 'Royal Opera House, Pune',
        category: 'theatre',
        dateTime: daysFromNow(28, 19),
        ticketPrice: 55,
        seatsAvailable: 80,
      },
    ];

    for (const evt of sampleEvents) {
      eventRepo.create(evt);
    }
  }
}
