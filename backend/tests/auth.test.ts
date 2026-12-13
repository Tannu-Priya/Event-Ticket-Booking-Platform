import request from 'supertest';
import jwt from 'jsonwebtoken';
import { Express } from 'express';
import { createApp } from '../src/app';
import { createTestDb, TestDbContext } from './testHelper';

describe('Auth API (/api/auth)', () => {
  let ctx: TestDbContext;
  let app: Express;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
    ctx = createTestDb();
    app = createApp(ctx.db);
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new normal user and returns a JWT token without passwordHash', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'alice@example.com',
          password: 'Password123',
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.id).toEqual(expect.any(Number));
      expect(res.body.user.passwordHash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, 'test-jwt-secret') as {
        userId: number;
        email: string;
        role: string;
      };
      expect(decoded.userId).toBe(res.body.user.id);
      expect(decoded.email).toBe('alice@example.com');
      expect(decoded.role).toBe('user');
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice',
          email: 'Alice@Example.com',
          password: 'Password123',
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Duplicate',
          email: 'alice@example.com',
          password: 'Password123',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid input (missing name, invalid email, short password) with 400', async () => {
      const resMissingName = await request(app)
        .post('/api/auth/register')
        .send({ email: 'bob@example.com', password: 'Password123' });
      expect(resMissingName.status).toBe(400);

      const resBadEmail = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'not-an-email', password: 'Password123' });
      expect(resBadEmail.status).toBe(400);

      const resShortPwd = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: '123' });
      expect(resShortPwd.status).toBe(400);
    });

    it('always assigns user role on public registration even if role=admin is supplied', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Sneaky User',
          email: 'sneaky@example.com',
          password: 'Password123',
          role: 'admin',
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'alice@example.com',
          password: 'Password123',
        });
    });

    it('logs in an existing user with valid credentials and returns JWT token', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'ALICE@example.com',
          password: 'Password123',
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects incorrect password with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@example.com',
          password: 'WrongPassword',
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects non-existent email with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nobody@example.com',
          password: 'Password123',
        });

      expect(res.status).toBe(401);
    });

    it('rejects missing credentials with 400', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@example.com' });

      expect(res.status).toBe(400);
    });
  });
});
