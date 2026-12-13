import Database from 'better-sqlite3';
import { EventRecord } from '../types';

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  includePast?: boolean;
}

export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: number): EventRecord | undefined {
    return this.db
      .prepare(
        `SELECT id, eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, createdAt, updatedAt
         FROM events WHERE id = ?`
      )
      .get(id) as EventRecord | undefined;
  }

  findByCode(eventCode: string): EventRecord | undefined {
    return this.db
      .prepare(
        `SELECT id, eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, createdAt, updatedAt
         FROM events WHERE LOWER(eventCode) = LOWER(?)`
      )
      .get(eventCode) as EventRecord | undefined;
  }

  findUpcoming(nowIso: string): EventRecord[] {
    return this.db
      .prepare(
        `SELECT id, eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, createdAt, updatedAt
         FROM events
         WHERE dateTime > ?
         ORDER BY dateTime ASC`
      )
      .all(nowIso) as EventRecord[];
  }

  findAll(): EventRecord[] {
    return this.db
      .prepare(
        `SELECT id, eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, createdAt, updatedAt
         FROM events
         ORDER BY dateTime ASC`
      )
      .all() as EventRecord[];
  }

  search(filters: EventSearchFilters, nowIso: string): EventRecord[] {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast) {
      conditions.push('dateTime > ?');
      params.push(nowIso);
    }
    if (filters.name) {
      conditions.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name}%`);
    }
    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(filters.category);
    }
    if (filters.startDate) {
      conditions.push('dateTime >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('dateTime <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticketPrice >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticketPrice <= ?');
      params.push(filters.maxPrice);
    }
    if (filters.q) {
      conditions.push(
        '(LOWER(name) LIKE LOWER(?) OR LOWER(venue) LIKE LOWER(?) OR LOWER(eventCode) LIKE LOWER(?) OR LOWER(category) LIKE LOWER(?))'
      );
      const pattern = `%${filters.q}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    return this.db
      .prepare(
        `SELECT id, eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable, createdAt, updatedAt
         FROM events ${whereClause}
         ORDER BY dateTime ASC`
      )
      .all(...params) as EventRecord[];
  }

  create(data: CreateEventData): EventRecord {
    const result = this.db
      .prepare(
        `INSERT INTO events (eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.eventCode,
        data.name,
        data.venue,
        data.category,
        data.dateTime,
        data.ticketPrice,
        data.seatsAvailable
      );

    const created = this.findById(Number(result.lastInsertRowid));
    if (!created) {
      throw new Error('Failed to retrieve created event');
    }
    return created;
  }

  update(id: number, data: UpdateEventData): EventRecord {
    const existing = this.findById(id);
    if (!existing) {
      throw new Error('Event not found during update');
    }

    const updated = {
      eventCode: data.eventCode ?? existing.eventCode,
      name: data.name ?? existing.name,
      venue: data.venue ?? existing.venue,
      category: data.category ?? existing.category,
      dateTime: data.dateTime ?? existing.dateTime,
      ticketPrice: data.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: data.seatsAvailable ?? existing.seatsAvailable,
    };

    this.db
      .prepare(
        `UPDATE events
         SET eventCode = ?, name = ?, venue = ?, category = ?, dateTime = ?, ticketPrice = ?, seatsAvailable = ?, updatedAt = datetime('now')
         WHERE id = ?`
      )
      .run(
        updated.eventCode,
        updated.name,
        updated.venue,
        updated.category,
        updated.dateTime,
        updated.ticketPrice,
        updated.seatsAvailable,
        id
      );

    return this.findById(id) as EventRecord;
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  adjustSeats(id: number, delta: number): EventRecord {
    this.db
      .prepare(
        `UPDATE events
         SET seatsAvailable = seatsAvailable + ?, updatedAt = datetime('now')
         WHERE id = ?`
      )
      .run(delta, id);
    return this.findById(id) as EventRecord;
  }
}
