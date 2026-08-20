import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/index.js';
import { db } from '../src/db/index.js';
import { users, projects } from '../src/db/schema.js';

// Setup DB schema
beforeAll(() => {
  const sqlite = db.$client;
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      email TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_email TEXT NOT NULL,
      title TEXT NOT NULL,
      book_text TEXT NOT NULL,
      current_step TEXT NOT NULL DEFAULT 'CREATED',
      execution_status TEXT NOT NULL DEFAULT 'IDLE',
      step_started_at INTEGER,
      last_error TEXT,
      gemini_file_uri TEXT,
      style_prompt TEXT,
      characters TEXT,
      chapters TEXT,
      FOREIGN KEY(user_email) REFERENCES users(email)
    );
  `);
});

afterEach(() => {
  const sqlite = db.$client;
  sqlite.exec(`
    DELETE FROM projects;
    DELETE FROM users;
  `);
});

describe('Projects API', () => {
  const testUser = { email: 'author@example.com', name: 'Author Name', createdAt: new Date() };

  beforeEach(() => {
    db.insert(users).values(testUser).run();
  });

  describe('GET /projects', () => {
    it('should reject requests without x-user-email header', async () => {
      const res = await request(app).get('/projects');
      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/Unauthorized/);
    });

    it('should return empty list when user has no projects', async () => {
      const res = await request(app)
        .get('/projects')
        .set('x-user-email', testUser.email);
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  describe('POST /projects', () => {
    it('should reject without title or bookText', async () => {
      const res = await request(app)
        .post('/projects')
        .set('x-user-email', testUser.email)
        .send({ title: 'Title only' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Title and bookText are required');
    });

    it('should create a project and return it', async () => {
      const res = await request(app)
        .post('/projects')
        .set('x-user-email', testUser.email)
        .send({ title: 'My Book', bookText: 'Once upon a time.' });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('My Book');
      expect(res.body.userEmail).toBe(testUser.email);
      expect(res.body.id).toBeDefined();
    });
  });
});
