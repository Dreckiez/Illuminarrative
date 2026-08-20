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

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('My Book');
      expect(res.body.userEmail).toBe(testUser.email);
      expect(res.body.id).toBeDefined();
    });
  });

  describe('POST /projects/:id/step', () => {
    it('should prevent duplicate execution if step is RUNNING', async () => {
      // Create project
      const createRes = await request(app)
        .post('/projects')
        .set('x-user-email', testUser.email)
        .send({ title: 'My Book', bookText: 'Once upon a time.' });
      const projectId = createRes.body.id;

      // Start step (this will set status to RUNNING)
      const step1Res = await request(app)
        .post(`/projects/${projectId}/step`)
        .set('x-user-email', testUser.email);
      
      expect(step1Res.status).toBe(200);

      // Try starting it again immediately
      const step2Res = await request(app)
        .post(`/projects/${projectId}/step`)
        .set('x-user-email', testUser.email);
        
      expect(step2Res.status).toBe(429);
      expect(step2Res.body.error).toMatch(/Step is currently running/);
    });
  });

  describe('POST /projects/:id/reset', () => {
    it('should reset FAILED or stuck states', async () => {
      // Create project
      const createRes = await request(app)
        .post('/projects')
        .set('x-user-email', testUser.email)
        .send({ title: 'My Book', bookText: 'Once upon a time.' });
      const projectId = createRes.body.id;

      // Manually force it to FAILED in db for test
      db.update(projects).set({ executionStatus: 'FAILED', lastError: 'API Error' }).run();

      const resetRes = await request(app)
        .post(`/projects/${projectId}/reset`)
        .set('x-user-email', testUser.email);
        
      expect(resetRes.status).toBe(200);
      
      const getRes = await request(app)
        .get(`/projects/${projectId}`)
        .set('x-user-email', testUser.email);
        
      expect(getRes.body.executionStatus).toBe('IDLE');
      expect(getRes.body.lastError).toBeNull();
    });
  });
});
