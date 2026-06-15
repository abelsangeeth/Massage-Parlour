import prisma from '../config/db';
import logger from '../config/logger';

export class SessionService {
  /**
   * Fetch all massage sessions.
   */
  async getAllSessions() {
    return prisma.session.findMany({
      orderBy: { price: 'asc' },
    });
  }

  /**
   * Fetch a single session by ID.
   */
  async getSessionById(id: string) {
    return prisma.session.findUnique({
      where: { id },
    });
  }

  /**
   * Seed default sessions if table is empty.
   */
  async seedDefaultSessions() {
    const count = await prisma.session.count();
    if (count > 0) {
      logger.info('Sessions already exist in the database, skipping seed.');
      return;
    }

    const defaultSessions = [
      {
        name: 'Kundi Session',
        description: 'An intensive and relaxing therapy targeting the glutes, lower back, and hips. Perfect for releasing deep muscle stiffness, correcting posture alignment, and melting tension.',
        durationMinutes: 60,
        price: 120.00,
        imageUrl: '/images/1.jpeg',
      },
      {
        name: 'Verbal Session',
        description: 'A conversational therapeutic session blended with guided sensory relaxation, breathing work, and soft touch. Excellent for mental decompression and emotional rejuvenation.',
        durationMinutes: 45,
        price: 90.00,
        imageUrl: '/images/2.jpeg',
      },
      {
        name: 'Happy Ending',
        description: 'The ultimate signature treatment. A luxurious head-to-toe full body massage using warm organic oils, hot compress, and guided meditation to provide total stress release and deep peace.',
        durationMinutes: 90,
        price: 180.00,
        imageUrl: '/images/1.jpeg',
      },
      {
        name: 'Swedish Serenity',
        description: 'Traditional full body massage using long gliding strokes, light-to-medium pressure, and custom aromatherapy oils to enhance circulation and deeply relax body and mind.',
        durationMinutes: 60,
        price: 100.00,
        imageUrl: '/images/2.jpeg',
      },
      {
        name: 'Hot Stone Healing',
        description: 'Smooth, heated basalt stones are placed on key energy centers and used as extensions of the therapist\'s hands to melt tight muscles and soothe nervous energy.',
        durationMinutes: 75,
        price: 140.00,
        imageUrl: '/images/1.jpeg',
      },
      {
        name: 'Deep Tissue Therapy',
        description: 'Designed for targeted chronic muscle tightness. Employs firm, slow strokes to realign deeper layers of muscles and connective tissue.',
        durationMinutes: 60,
        price: 130.00,
        imageUrl: '/images/2.jpeg',
      },
    ];

    for (const session of defaultSessions) {
      await prisma.session.create({
        data: session,
      });
    }

    logger.info(`Successfully seeded ${defaultSessions.length} premium massage sessions!`);
  }
}

export const sessionService = new SessionService();
