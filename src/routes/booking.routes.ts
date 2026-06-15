import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { validate } from '../middleware/validation.middleware';
import { authMiddleware } from '../middleware/auth.middleware';
import { CreateBookingSchema } from '../utils/schemas';

const router = Router();

// Apply authentication to all booking routes
router.use(authMiddleware);

router.post('/', validate({ body: CreateBookingSchema }), bookingController.createBooking);
router.get('/', bookingController.getUserBookings);
router.patch('/:id/cancel', bookingController.cancelBooking);

export default router;
