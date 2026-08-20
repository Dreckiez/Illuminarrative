import { Router } from 'express';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';

const router = Router();

router.post('/', async (req, res) => {
  const { email, name } = req.body;
  if (!email || !name) {
    return res.status(400).json({ error: 'Email and name are required' });
  }

  try {
    const existing = db.select().from(users).where(eq(users.email, email)).get();
    
    if (!existing) {
      db.insert(users).values({
        email,
        name,
        createdAt: new Date(),
      }).run();
    } else {
      // Update name if different
      if (existing.name !== name) {
        db.update(users).set({ name }).where(eq(users.email, email)).run();
      }
    }
    
    res.json({ email, name });
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
