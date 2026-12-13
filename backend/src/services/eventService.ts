import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError';
import {
  CreateEventData,
  EventRepository,
  EventSearchFilters,
  UpdateEventData,
} from '../repositories/eventRepository';
import { EventRecord } from '../types';

export interface SearchQueryInput {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  q?: string;
  includePast?: boolean;
}

export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  createEvent(input: Partial<CreateEventData>): EventRecord {
    const eventCode = this.requireNonEmptyString(input.eventCode, 'Event code');
    const name = this.requireNonEmptyString(input.name, 'Event name');
    const venue = this.requireNonEmptyString(input.venue, 'Venue');
    const category = this.requireNonEmptyString(input.category, 'Category');
    const dateTime = this.parseIsoDate(input.dateTime, 'Event date and time');
    const ticketPrice = this.parseNonNegativeNumber(input.ticketPrice, 'Ticket price');
    const seatsAvailable = this.parseNonNegativeInteger(input.seatsAvailable, 'Seats available');

    const duplicate = this.eventRepository.findByCode(eventCode);
    if (duplicate) {
      throw new ConflictError(`An event with event code "${eventCode}" already exists`);
    }

    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
    });
  }

  listUpcomingEvents(includePast = false): EventRecord[] {
    if (includePast) {
      return this.eventRepository.findAll();
    }
    return this.eventRepository.findUpcoming(new Date().toISOString());
  }

  searchEvents(query: SearchQueryInput): EventRecord[] {
    const filters: EventSearchFilters = {
      includePast: query.includePast,
    };

    if (query.name?.trim()) filters.name = query.name.trim();
    if (query.venue?.trim()) filters.venue = query.venue.trim();
    if (query.category?.trim()) filters.category = query.category.trim();
    if (query.q?.trim()) filters.q = query.q.trim();

    if (query.startDate) {
      filters.startDate = this.parseIsoDate(query.startDate, 'Start date');
    }
    if (query.endDate) {
      filters.endDate = this.parseIsoDate(query.endDate, 'End date');
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      filters.minPrice = this.parseNonNegativeNumber(Number(query.minPrice), 'Minimum price');
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filters.maxPrice = this.parseNonNegativeNumber(Number(query.maxPrice), 'Maximum price');
    }

    return this.eventRepository.search(filters, new Date().toISOString());
  }

  updateEvent(id: number, input: Partial<UpdateEventData>): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const patch: UpdateEventData = {};

    if (input.eventCode !== undefined) {
      const code = this.requireNonEmptyString(input.eventCode, 'Event code');
      const duplicate = this.eventRepository.findByCode(code);
      if (duplicate && duplicate.id !== id) {
        throw new ConflictError(`An event with event code "${code}" already exists`);
      }
      patch.eventCode = code;
    }
    if (input.name !== undefined) {
      patch.name = this.requireNonEmptyString(input.name, 'Event name');
    }
    if (input.venue !== undefined) {
      patch.venue = this.requireNonEmptyString(input.venue, 'Venue');
    }
    if (input.category !== undefined) {
      patch.category = this.requireNonEmptyString(input.category, 'Category');
    }
    if (input.dateTime !== undefined) {
      patch.dateTime = this.parseIsoDate(input.dateTime, 'Event date and time');
    }
    if (input.ticketPrice !== undefined) {
      patch.ticketPrice = this.parseNonNegativeNumber(input.ticketPrice, 'Ticket price');
    }
    if (input.seatsAvailable !== undefined) {
      patch.seatsAvailable = this.parseNonNegativeInteger(input.seatsAvailable, 'Seats available');
    }

    return this.eventRepository.update(id, patch);
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  private requireNonEmptyString(value: unknown, label: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new BadRequestError(`${label} is required`);
    }
    return value.trim();
  }

  private parseIsoDate(value: unknown, label: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new BadRequestError(`${label} is required`);
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestError(`${label} must be a valid date`);
    }
    return parsed.toISOString();
  }

  private parseNonNegativeNumber(value: unknown, label: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new BadRequestError(`${label} must be a non-negative number`);
    }
    return value;
  }

  private parseNonNegativeInteger(value: unknown, label: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new BadRequestError(`${label} must be a whole non-negative integer`);
    }
    return value;
  }
}
