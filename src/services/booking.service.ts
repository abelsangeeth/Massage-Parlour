import prisma from '../config/db';
import { BadRequestError, NotFoundError } from '../utils/errors';

export class BookingService {
  /**
   * Create a new booking for a user.
   */
  async createBooking(userId: string, sessionId: string, bookingTime: Date) {
    // Validate that the booking time is in the future
    if (bookingTime <= new Date()) {
      throw new BadRequestError('Booking date/time must be in the future');
    }

    // Verify session exists
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });
    if (!session) {
      throw new NotFoundError('Selected massage session does not exist');
    }

    // Check if user has an overlapping booking (or just let them book multiple)
    // For premium robustness, we check if they already booked a session at the exact same hour
    const startHour = new Date(bookingTime);
    startHour.setMinutes(0, 0, 0);
    const endHour = new Date(startHour.getTime() + 60 * 60 * 1000);

    const overlap = await prisma.booking.findFirst({
      where: {
        userId,
        bookingTime: {
          gte: startHour,
          lt: endHour,
        },
        status: { not: 'CANCELLED' },
      },
    });

    if (overlap) {
      throw new BadRequestError('You already have another active booking within this hour.');
    }

    return prisma.booking.create({
      data: {
        userId,
        sessionId,
        bookingTime,
        status: 'CONFIRMED', // Simple instant confirmation for ease of use
      },
      include: {
        session: true,
      },
    });
  }

  /**
   * Get all bookings for a specific user.
   */
  async getUserBookings(userId: string) {
    return prisma.booking.findMany({
      where: { userId },
      include: {
        session: true,
      },
      orderBy: {
        bookingTime: 'asc',
      },
    });
  }

  /**
   * Cancel a booking.
   */
  async cancelBooking(userId: string, bookingId: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundError('Booking record not found');
    }

    if (booking.userId !== userId) {
      throw new BadRequestError('You do not have permission to cancel this booking');
    }

    if (booking.status === 'CANCELLED') {
      throw new BadRequestError('Booking is already cancelled');
    }

    // Bookings can only be cancelled if they are in the future
    if (booking.bookingTime <= new Date()) {
      throw new BadRequestError('Cannot cancel bookings that have already started or passed');
    }

    return prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
      include: {
        session: true,
      },
    });
  }
}

export const bookingService = new BookingService();
