import request from 'supertest';
import { Express } from 'express';
import { createApp } from '../src/app';
import { createTestDb, seedAuthUser, TestDbContext } from './testHelper';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let ctx: TestDbContext;
  let app: Express;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    ctx = createTestDb();
    app = createApp(ctx.db);

    const admin = await seedAuthUser(ctx.db, { role: 'admin', email: 'admin@test.com' });
    const user = await seedAuthUser(ctx.db, { role: 'user', email: 'user@test.com' });
    adminToken = admin.token;
    userToken = user.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to /api/events with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('forbids normal users from creating, updating, or deleting events (403)', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-101',
          name: 'Rock Concert',
          venue: 'Main Arena',
          category: 'concert',
          dateTime: futureIso(10),
          ticketPrice: 50,
          seatsAvailable: 100,
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .put('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create a valid event and returns 201', async () => {
      const dateTime = futureIso(15);
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'Tech Summit 2026',
          venue: 'Convention Center',
          category: 'conference',
          dateTime,
          ticketPrice: 120.5,
          seatsAvailable: 250,
        });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventCode: 'CONF-2026',
        name: 'Tech Summit 2026',
        venue: 'Convention Center',
        category: 'conference',
        dateTime,
        ticketPrice: 120.5,
        seatsAvailable: 250,
      });
      expect(res.body.id).toEqual(expect.any(Number));
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      const payload = {
        eventCode: 'UNIQUE-01',
        name: 'First Event',
        venue: 'Hall A',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 40,
        seatsAvailable: 80,
      };

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(first.status).toBe(201);

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Second Event' });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/event code/i);
    });

    it('rejects invalid event payload (negative price, negative seats, missing fields) with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-01',
          name: 'Bad Event',
          venue: 'Hall A',
          category: 'sports',
          dateTime: futureIso(5),
          ticketPrice: -10,
          seatsAvailable: 10,
        });
      expect(res.status).toBe(400);

      const resMissing = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Incomplete' });
      expect(resMissing.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events ordered chronologically', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Show',
          venue: 'Old Theater',
          category: 'theatre',
          dateTime: pastIso(3),
          ticketPrice: 30,
          seatsAvailable: 20,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'LATER-01',
          name: 'Later Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureIso(20),
          ticketPrice: 90,
          seatsAvailable: 100,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SOON-01',
          name: 'Soon Conference',
          venue: 'Hub',
          category: 'conference',
          dateTime: futureIso(4),
          ticketPrice: 60,
          seatsAvailable: 50,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].eventCode).toBe('SOON-01');
      expect(res.body[1].eventCode).toBe('LATER-01');
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'JAZZ-01',
          name: 'Midnight Jazz Night',
          venue: 'Blue Note Club',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 45,
          seatsAvailable: 60,
        },
        {
          eventCode: 'TECH-02',
          name: 'Cloud Native Conf',
          venue: 'Grand Convention Center',
          category: 'conference',
          dateTime: futureIso(15),
          ticketPrice: 199,
          seatsAvailable: 300,
        },
        {
          eventCode: 'FOOT-03',
          name: 'Championship Derby',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(30),
          ticketPrice: 80,
          seatsAvailable: 500,
        },
      ];

      for (const evt of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters events by name, venue, category, date range, and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=Jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body).toHaveLength(1);
      expect(byName.body[0].eventCode).toBe('JAZZ-01');

      const byVenue = await request(app)
        .get('/api/events/search?venue=Stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body).toHaveLength(1);
      expect(byVenue.body[0].eventCode).toBe('FOOT-03');

      const byCategory = await request(app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body).toHaveLength(1);
      expect(byCategory.body[0].eventCode).toBe('TECH-02');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=40&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body).toHaveLength(2);

      const startDate = futureIso(10);
      const endDate = futureIso(20);
      const byDate = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body).toHaveLength(1);
      expect(byDate.body[0].eventCode).toBe('TECH-02');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('updates an event and rejects duplicate eventCode on update with 409', async () => {
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'theatre',
          dateTime: futureIso(8),
          ticketPrice: 50,
          seatsAvailable: 40,
        });

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'theatre',
          dateTime: futureIso(9),
          ticketPrice: 60,
          seatsAvailable: 40,
        });

      const conflictRes = await request(app)
        .put(`/api/events/${second.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-A' });
      expect(conflictRes.status).toBe(409);

      const updateRes = await request(app)
        .put(`/api/events/${first.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Event A Updated', ticketPrice: 75 });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.name).toBe('Event A Updated');
      expect(updateRes.body.ticketPrice).toBe(75);
      expect(updateRes.body.eventCode).toBe('EVT-A');
    });

    it('deletes an event and returns 404 when deleting non-existent event', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-01',
          name: 'Disposable Event',
          venue: 'Room 1',
          category: 'conference',
          dateTime: futureIso(6),
          ticketPrice: 25,
          seatsAvailable: 10,
        });

      const delRes = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const delAgain = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delAgain.status).toBe(404);
    });
  });
});
