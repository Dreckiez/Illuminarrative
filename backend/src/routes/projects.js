import { Router } from 'express';
import { db } from '../db/index.js';
import { projects } from '../db/schema.js';
import { eq, desc } from 'drizzle-orm';
import crypto from 'crypto';

const router = Router();

// GET /projects: Fetch all projects for the authenticated user
router.get('/', (req, res) => {
  try {
    const userProjects = db.select().from(projects).where(eq(projects.userEmail, req.userEmail)).orderBy(desc(projects.id)).all();
    
    // Parse JSON fields before sending
    const formatted = userProjects.map(p => ({
      ...p,
      characters: p.characters ? JSON.parse(p.characters) : [],
      chapters: p.chapters ? JSON.parse(p.chapters) : []
    }));
    
    res.json(formatted);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /projects: Create a new project
router.post('/', (req, res) => {
  const { title, bookText } = req.body;
  if (!title || !bookText) {
    return res.status(400).json({ error: 'Title and bookText are required' });
  }

  try {
    const id = crypto.randomBytes(4).toString('hex');
    
    db.insert(projects).values({
      id,
      userEmail: req.userEmail,
      title,
      bookText,
      currentStep: 'CREATED',
      executionStatus: 'IDLE',
      characters: JSON.stringify([]),
      chapters: JSON.stringify([])
    }).run();
    
    const newProject = db.select().from(projects).where(eq(projects.id, id)).get();
    res.json(newProject);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /projects/:id: Fetch specific project state
router.get('/:id', (req, res) => {
  try {
    const project = db.select().from(projects).where(eq(projects.id, req.params.id)).get();
    
    if (!project || project.userEmail !== req.userEmail) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    res.json({
      ...project,
      characters: project.characters ? JSON.parse(project.characters) : [],
      chapters: project.chapters ? JSON.parse(project.chapters) : []
    });
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /projects/:id/step: Trigger next pipeline step (Scaffold)
router.post('/:id/step', async (req, res) => {
  try {
    const project = db.select().from(projects).where(eq(projects.id, req.params.id)).get();
    if (!project || project.userEmail !== req.userEmail) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Check if locked
    if (project.executionStatus === 'RUNNING') {
      const startedAt = new Date(project.stepStartedAt);
      const now = new Date();
      const diffMins = (now - startedAt) / 1000 / 60;
      
      if (diffMins < 2) {
        return res.status(429).json({ error: 'Step is currently running. Please wait.' });
      }
      // If > 2 mins, we assume it crashed and allow the retry to proceed
    }
    
    // Lock the step
    db.update(projects).set({ 
      executionStatus: 'RUNNING',
      stepStartedAt: new Date(),
      lastError: null
    }).where(eq(projects.id, project.id)).run();
    
    // Return immediately so frontend can poll. 
    // In a real implementation, we would spawn a background worker or async function here
    // to actually call Gemini. We will build that in Phase 3.
    
    // Async worker simulation for now
    setTimeout(() => {
      // Dummy success after 2 seconds (to be replaced by real Gemini API calls)
      db.update(projects).set({ 
        executionStatus: 'IDLE',
        currentStep: 'STYLE_SET' // Hardcoded for scaffold testing
      }).where(eq(projects.id, project.id)).run();
    }, 2000);
    
    res.json({ success: true, message: 'Step started' });
    
  } catch (error) {
    console.error('Error starting step:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
