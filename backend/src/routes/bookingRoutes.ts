import { Router } from 'express';
import { BookingController } from '../controllers/bookingController';
import { authenticate } from '../middleware/authMiddleware';

export function createBookingRoutes(controller: BookingController): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', controller.myBookings);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
