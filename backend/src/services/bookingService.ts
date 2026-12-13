import Database from 'better-sqlite3';
import { BadRequestError, ForbiddenError, NotFoundError } from '../errors/AppError';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { BookingRecord, BookingWithEvent, EventRecord } from '../types';

export class BookingService {
  constructor(
    private readonly db: Database.Database,
    private readonly eventRepository: EventRepository,
    private readonly bookingRepository: BookingRepository
  ) {}

  bookTickets(userId: number, eventId: number, tickets: unknown): BookingRecord {
    const ticketCount = this.parsePositiveWholeNumber(tickets, 'Ticket count');

    const runBooking = this.db.transaction((): BookingRecord => {
      const event = this.eventRepository.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot book tickets for a past event');
      }

      if (ticketCount > event.seatsAvailable) {
        throw new BadRequestError(
          `Not enough seats available. Requested ${ticketCount}, available ${event.seatsAvailable}`
        );
      }

      this.eventRepository.adjustSeats(eventId, -ticketCount);
      const totalPrice = Number((event.ticketPrice * ticketCount).toFixed(2));

      return this.bookingRepository.create({
        userId,
        eventId,
        tickets: ticketCount,
        totalPrice,
        bookingDateTime: new Date().toISOString(),
      });
    });

    return runBooking();
  }

  addSeats(eventId: number, seats: unknown): EventRecord {
    const seatsToAdd = this.parsePositiveWholeNumber(seats, 'Seats');

    const event = this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    return this.eventRepository.adjustSeats(eventId, seatsToAdd);
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  cancelBooking(bookingId: number, userId: number): BookingRecord {
    const runCancellation = this.db.transaction((): BookingRecord => {
      const booking = this.bookingRepository.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new BadRequestError('Booking is already cancelled');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new BadRequestError('Cannot cancel booking after the event has already started');
      }

      this.eventRepository.adjustSeats(event.id, booking.tickets);
      return this.bookingRepository.markCancelled(booking.id);
    });

    return runCancellation();
  }

  private parsePositiveWholeNumber(value: unknown, label: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw new BadRequestError(`${label} must be a whole number of at least 1`);
    }
    return value;
  }
}
