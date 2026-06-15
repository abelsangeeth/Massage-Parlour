import { z } from 'zod';

export const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
});

export const VerifyRegistrationSchema = z.object({
  email: z.string().email('Invalid email address'),
  code: z.string().length(6, 'OTP code must be exactly 6 digits'),
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const VerifyLoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  code: z.string().length(6, 'OTP code must be exactly 6 digits'),
});

export const CreateBookingSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID'),
  bookingTime: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid date-time string',
  }),
});
