import request from 'supertest';
import app from '../src/app';
import prisma from '../src/config/db';

describe('Adith Massage Parlour API Integration Tests', () => {
  const testEmail = `test_${Date.now()}@parlour.com`;
  const testPassword = 'securepassword123';
  const testName = 'Test User';

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    // Clean up testing residues
    await prisma.user.delete({ where: { email: testEmail } }).catch(() => {});
    await prisma.oTP.delete({ where: { email: testEmail } }).catch(() => {});
    await prisma.$disconnect();
  });

  describe('GET /health', () => {
    it('should return 200 and UP status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'UP');
    });
  });

  describe('GET /api/sessions', () => {
    it('should return a list of massage sessions', async () => {
      // First ensure there's at least one session in DB (or mock/seed it in tests)
      await prisma.session.upsert({
        where: { name: 'Test Session' },
        update: {},
        create: {
          name: 'Test Session',
          description: 'For testing purposes only.',
          durationMinutes: 30,
          price: 50.0,
          imageUrl: '/images/1.jpeg',
        },
      });

      const res = await request(app).get('/api/sessions');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      
      // Cleanup test session
      await prisma.session.delete({ where: { name: 'Test Session' } }).catch(() => {});
    });
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user and prompt for OTP verification', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: testEmail,
          password: testPassword,
          name: testName,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('requiresVerification', true);
      expect(res.body.data).toHaveProperty('email', testEmail);
    });

    it('should fail registration if email is duplicate', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: testEmail,
          password: testPassword,
          name: testName,
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('RESOURCE_CONFLICT');
    });

    it('should fail registration if data is invalid (Zod check)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: '123', // less than 6 characters
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
