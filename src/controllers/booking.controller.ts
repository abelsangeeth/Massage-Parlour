import { Request, Response, NextFunction } from 'express';
import { bookingService } from '../services/booking.service';
import { sendResponse } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class BookingController {
  async createBooking(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Unauthorized access');
      }
      const { sessionId, bookingTime } = req.body;
      const parsedBookingTime = new Date(bookingTime);
      const booking = await bookingService.createBooking(req.user.id, sessionId, parsedBookingTime);
      return sendResponse(res, 201, booking);
    } catch (error) {
      next(error);
    }
  }

  async getUserBookings(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Unauthorized access');
      }
      const bookings = await bookingService.getUserBookings(req.user.id);
      return sendResponse(res, 200, bookings);
    } catch (error) {
      next(error);
    }
  }

  async cancelBooking(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Unauthorized access');
      }
      const { id } = req.params;
      const result = await bookingService.cancelBooking(req.user.id, id);
      return sendResponse(res, 200, result);
    } catch (error) {
      next(error);
    }
  }
}

export const bookingController = new BookingController();
