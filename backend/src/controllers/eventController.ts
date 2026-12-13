import { NextFunction, Response } from 'express';
import { BadRequestError } from '../errors/AppError';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { EventService } from '../services/eventService';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body);
      res.status(201).json(event);
    } catch (error) {
      next(error);
    }
  };

  list = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.user?.role === 'admin' && req.query.includePast === 'true';
      const events = this.eventService.listUpcomingEvents(includePast);
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  search = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.user?.role === 'admin' && req.query.includePast === 'true';
      const events = this.eventService.searchEvents({
        name: req.query.name as string | undefined,
        venue: req.query.venue as string | undefined,
        category: req.query.category as string | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        minPrice: req.query.minPrice as string | undefined,
        maxPrice: req.query.maxPrice as string | undefined,
        q: req.query.q as string | undefined,
        includePast,
      });
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  };

  update = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseEventId(req.params.id);
      const event = this.eventService.updateEvent(id, req.body);
      res.status(200).json(event);
    } catch (error) {
      next(error);
    }
  };

  remove = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      const id = this.parseEventId(req.params.id);
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  private parseEventId(rawId: string | string[]): number {
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestError('Invalid event ID');
    }
    return id;
  }
}
