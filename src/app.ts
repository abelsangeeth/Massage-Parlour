import express from 'express';
import path from 'path';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { correlationIdMiddleware } from './middleware/correlationId.middleware';
import { errorMiddleware } from './middleware/error.middleware';
import authRoutes from './routes/auth.routes';
import sessionRoutes from './routes/session.routes';
import bookingRoutes from './routes/booking.routes';
import logger from './config/logger';

const app = express();

// Security Headers via Helmet (with script/style CSP updates to allow our frontend inline scripts if any, or general access)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "http:", "https:"],
      },
    },
  })
);

// CORS Configurations
app.use(
  cors({
    origin: true, // Allow all origins for local testing, or configure specific domains
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id'],
  })
);

// Rate limiting to protect endpoints
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests from this IP, please try again after 15 minutes',
      details: [],
    },
  },
});
app.use('/api/', limiter);

// Request parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Correlation ID Tracking
app.use(correlationIdMiddleware);

// Request logging middleware
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    correlationId: req.correlationId,
    query: req.query,
    ip: req.ip,
  });
  next();
});

// Serve Static Frontend
app.use(express.static(path.join(__dirname, 'public')));

// Serve Massage Images (located in root directory /images)
app.use('/images', express.static(path.join(__dirname, '../images')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/bookings', bookingRoutes);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'UP',
    timestamp: new Date().toISOString(),
  });
});

// Centralized error handling
app.use(errorMiddleware);

// 404 Route handler for API
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'API_ENDPOINT_NOT_FOUND',
      message: `API route ${req.method} ${req.baseUrl} does not exist`,
      details: [],
    },
  });
});

export default app;
