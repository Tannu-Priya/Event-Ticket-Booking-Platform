import Database from 'better-sqlite3';
import { BookingRecord, BookingWithEvent } from '../types';

export interface CreateBookingData {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookingDateTime: string;
}

export class BookingRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: number): BookingRecord | undefined {
    return this.db
      .prepare(
        `SELECT id, userId, eventId, tickets, totalPrice, bookingDateTime, status
         FROM bookings WHERE id = ?`
      )
      .get(id) as BookingRecord | undefined;
  }

  findByUserIdWithEvent(userId: number): BookingWithEvent[] {
    return this.db
      .prepare(
        `SELECT
           b.id,
           b.userId,
           b.eventId,
           b.tickets,
           b.totalPrice,
           b.bookingDateTime,
           b.status,
           e.eventCode,
           e.name AS eventName,
           e.venue,
           e.category,
           e.dateTime AS eventDateTime,
           e.ticketPrice
         FROM bookings b
         INNER JOIN events e ON e.id = b.eventId
         WHERE b.userId = ?
         ORDER BY b.bookingDateTime DESC, b.id DESC`
      )
      .all(userId) as BookingWithEvent[];
  }

  create(data: CreateBookingData): BookingRecord {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (userId, eventId, tickets, totalPrice, bookingDateTime, status)
         VALUES (?, ?, ?, ?, ?, 'confirmed')`
      )
      .run(
        data.userId,
        data.eventId,
        data.tickets,
        data.totalPrice,
        data.bookingDateTime
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve created booking');
    }
    return created;
  }

  markCancelled(id: number): BookingRecord {
    this.db
      .prepare(`UPDATE bookings SET status = 'cancelled' WHERE id = ?`)
      .run(id);
    return this.findById(id) as BookingRecord;
  }
}
