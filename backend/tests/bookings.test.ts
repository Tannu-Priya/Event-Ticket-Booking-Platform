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

describe('Bookings & Seat Management API', () => {
  let ctx: TestDbContext;
  let app: Express;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let upcomingEventId: number;
  let pastEventId: number;

  beforeEach(async () => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    ctx = createTestDb();
    app = createApp(ctx.db);

    const admin = await seedAuthUser(ctx.db, { role: 'admin', email: 'admin@test.com' });
    const alice = await seedAuthUser(ctx.db, { role: 'user', email: 'alice@test.com' });
    const bob = await seedAuthUser(ctx.db, { role: 'user', email: 'bob@test.com' });

    adminToken = admin.token;
    aliceToken = alice.token;
    bobToken = bob.token;

    const upcomingRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'ROCK-01',
        name: 'Rock Arena Tour',
        venue: 'City Stadium',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 50,
        seatsAvailable: 10,
      });
    upcomingEventId = upcomingRes.body.id;

    const pastRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'OLD-01',
        name: 'Past Gala',
        venue: 'Old Hall',
        category: 'theatre',
        dateTime: pastIso(2),
        ticketPrice: 30,
        seatsAvailable: 20,
      });
    pastEventId = pastRes.body.id;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores totalPrice at time of booking, and decreases seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 150,
        status: 'confirmed',
      });
      expect(res.body.bookingDateTime).toBeDefined();

      // Verify seats decreased to 7
      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body[0].seatsAvailable).toBe(7);

      // Update event price later and ensure existing booking retains original totalPrice
      await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 100 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.body[0].totalPrice).toBe(150);
    });

    it('rejects booking more tickets than available and keeps seats unchanged', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/available|enough/i);

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body[0].seatsAvailable).toBe(10);
    });

    it('rejects non-integer, zero, or negative ticket counts and keeps seats unchanged', async () => {
      for (const badTickets of [0, -2, 1.5, 'two', null]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }

      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body[0].seatsAvailable).toBe(10);
    });

    it('rejects booking a past event with 400', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|already started/i);
    });

    it('returns 404 when booking a non-existent event', async () => {
      const notFoundRes = await request(app)
        .post('/api/events/99999/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });
      expect(notFoundRes.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and rejects non-admin users with 403', async () => {
      const forbidden = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 25 });
      expect(forbidden.status).toBe(403);

      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('rejects invalid seat additions (0, negative, decimal) with 400', async () => {
      for (const badSeats of [0, -5, 2.5]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: badSeats });
        expect(res.status).toBe(400);
      }
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only bookings belonging to the logged-in user with event details', async () => {
      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1 });

      const aliceRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body).toHaveLength(1);
      expect(aliceRes.body[0]).toMatchObject({
        tickets: 2,
        totalPrice: 100,
        status: 'confirmed',
        eventCode: 'ROCK-01',
        eventName: 'Rock Arena Tour',
        venue: 'City Stadium',
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('allows booking owner to cancel before event starts and restores seats', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('cancelled');

      // Seats restored back to 10
      const eventsRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(eventsRes.body[0].seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('forbids another user (or admin) from cancelling someone else’s booking with 403', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.id;

      const bobCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobCancel.status).toBe(403);

      const adminCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.id;

      // Move event date into the past
      ctx.db
        .prepare('UPDATE events SET dateTime = ? WHERE id = ?')
        .run(pastIso(1), upcomingEventId);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/already started|past/i);
    });
  });
});
