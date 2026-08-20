import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Auth Guard Middleware
const authGuard = (req, res, next) => {
  const email = req.headers['x-user-email'];
  if (!email) {
    return res.status(401).json({ error: 'Unauthorized. Missing x-user-email header.' });
  }
  req.userEmail = email;
  next();
};

app.use('/auth', authRoutes);
app.use('/projects', authGuard, projectRoutes);

const PORT = process.env.PORT || 3001;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
  });
}

export default app;
