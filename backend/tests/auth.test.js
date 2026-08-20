import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/index.js';
import { db } from '../src/db/index.js';
import { users } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

// Setup DB schema
beforeAll(() => {
  const sqlite = db.$client;
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      email TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
});

afterEach(() => {
  db.$client.exec('DELETE FROM users');
});

describe('POST /auth', () => {
  it('should create a new user when email does not exist', async () => {
    const res = await request(app)
      .post('/auth')
      .send({ email: 'new@example.com', name: 'New User' });

    expect(res.status).toBe(200);
    expect(res.body.email).toBe('new@example.com');
    expect(res.body.name).toBe('New User');

    const inDb = db.select().from(users).where(eq(users.email, 'new@example.com')).get();
    expect(inDb).toBeDefined();
    expect(inDb.name).toBe('New User');
  });

  it('should reject login if name does not match existing user', async () => {
    // Seed DB
    db.insert(users).values({ email: 'existing@example.com', name: 'Old Name', createdAt: new Date() }).run();

    const res = await request(app)
      .post('/auth')
      .send({ email: 'existing@example.com', name: 'Wrong Name' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Name is not correct for this email.');
  });

  it('should accept login if name matches exactly', async () => {
    // Seed DB
    db.insert(users).values({ email: 'match@example.com', name: 'Exact Name', createdAt: new Date() }).run();

    const res = await request(app)
      .post('/auth')
      .send({ email: 'match@example.com', name: 'Exact Name' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Exact Name');
  });

  it('should return 400 if missing fields', async () => {
    const res = await request(app)
      .post('/auth')
      .send({ name: 'Only Name' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Email and name are required');
  });
});
