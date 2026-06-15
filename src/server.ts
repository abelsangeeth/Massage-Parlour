import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

import app from './app';
import logger from './config/logger';
import prisma from './config/db';
import { sessionService } from './services/session.service';

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  try {
    // 1. Verify DB Connection
    logger.info('Connecting to SQLite Database...');
    await prisma.$connect();
    logger.info('Database connected successfully.');

    // 2. Run Database Seeding
    logger.info('Checking/Seeding database sessions...');
    await sessionService.seedDefaultSessions();

    // 3. Start Server
    const server = app.listen(PORT, () => {
      logger.info(`===============================================`);
      logger.info(`  Server running in ${process.env.NODE_ENV || 'development'} mode`);
      logger.info(`  App listening on URL: http://localhost:${PORT}`);
      logger.info(`===============================================`);
    });

    // 4. Graceful Shutdown
    const shutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Shutting down server gracefully...`);
      server.close(async () => {
        logger.info('Http server closed.');
        await prisma.$disconnect();
        logger.info('Database connections closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();
