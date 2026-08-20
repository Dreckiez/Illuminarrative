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
    res.json({
      ...newProject,
      characters: newProject.characters ? JSON.parse(newProject.characters) : [],
      chapters: newProject.chapters ? JSON.parse(newProject.chapters) : []
    });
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

import { 
  uploadBookText, 
  generateStyle, 
  generateCharacters, 
  generatePortraits, 
  generateChapters, 
  generateIllustrations 
} from '../services/gemini.js';

// ... (other imports stay the same, but wait, replace_file_content only replaces the target content, so I'll replace the whole POST /:id/step block and add imports)

async function runPipelineStep(projectId) {
  try {
    const project = db.select().from(projects).where(eq(projects.id, projectId)).get();
    if (!project || project.executionStatus !== 'RUNNING') return;
    
    // Parse JSON
    const characters = project.characters ? JSON.parse(project.characters) : [];
    const chapters = project.chapters ? JSON.parse(project.chapters) : [];
    let fileUri = project.geminiFileUri;
    
    // 1. STYLE_SET
    if (project.currentStep === 'CREATED') {
      if (!fileUri) {
        fileUri = await uploadBookText(project.id, project.bookText);
      }
      
      const stylePrompt = project.stylePrompt || await generateStyle(fileUri);
      
      db.update(projects).set({
        geminiFileUri: fileUri,
        stylePrompt,
        currentStep: 'STYLE_SET',
        executionStatus: 'IDLE'
      }).where(eq(projects.id, projectId)).run();
    }
    
    // 2. CHARACTERS_GENERATED
    else if (project.currentStep === 'STYLE_SET') {
      const generatedChars = await generateCharacters(fileUri, project.stylePrompt);
      
      db.update(projects).set({
        characters: JSON.stringify(generatedChars),
        currentStep: 'CHARACTERS_GENERATED',
        executionStatus: 'IDLE'
      }).where(eq(projects.id, projectId)).run();
    }
    
    // 3. PORTRAITS_GENERATED
    else if (project.currentStep === 'CHARACTERS_GENERATED') {
      const updatedChars = await generatePortraits(project.id, characters, project.stylePrompt);
      
      db.update(projects).set({
        characters: JSON.stringify(updatedChars),
        currentStep: 'PORTRAITS_GENERATED',
        executionStatus: 'IDLE'
      }).where(eq(projects.id, projectId)).run();
    }
    
    // 4. CHAPTERS_GENERATED
    else if (project.currentStep === 'PORTRAITS_GENERATED') {
      const generatedChapters = await generateChapters(fileUri, characters, project.stylePrompt);
      
      db.update(projects).set({
        chapters: JSON.stringify(generatedChapters),
        currentStep: 'CHAPTERS_GENERATED',
        executionStatus: 'IDLE'
      }).where(eq(projects.id, projectId)).run();
    }
    
    // 5. DONE (Illustrations)
    else if (project.currentStep === 'CHAPTERS_GENERATED') {
      const updatedChapters = await generateIllustrations(project.id, chapters, characters, project.stylePrompt);
      
      db.update(projects).set({
        chapters: JSON.stringify(updatedChapters),
        currentStep: 'DONE',
        executionStatus: 'IDLE'
      }).where(eq(projects.id, projectId)).run();
    }
    
  } catch (error) {
    console.error(`Pipeline step failed for project ${projectId}:`, error);
    db.update(projects).set({
      executionStatus: 'FAILED',
      lastError: humanizeError(error)
    }).where(eq(projects.id, projectId)).run();
  }
}

/**
 * Converts raw API/SDK errors into short, user-friendly messages.
 */
function humanizeError(error) {
  const msg = error?.message || String(error);

  if (msg.includes('API_KEY_INVALID') || msg.includes('API key not valid')) {
    return 'The Gemini API key is invalid or expired. Please check your GEMINI_API_KEY in the backend .env file and restart the server.';
  }
  if (msg.includes('QUOTA_EXCEEDED') || msg.includes('429') || msg.includes('Resource has been exhausted')) {
    return 'API rate limit reached. Please wait a minute and retry.';
  }
  if (msg.includes('PERMISSION_DENIED')) {
    return 'Permission denied. Your API key may not have access to this model.';
  }
  if (msg.includes('NOT_FOUND') || msg.includes('404')) {
    return 'The requested AI model was not found. It may be unavailable in your region or API plan.';
  }
  if (msg.includes('DEADLINE_EXCEEDED') || msg.includes('timeout')) {
    return 'The request timed out. The AI service may be under heavy load — please retry.';
  }
  if (msg.includes('fetch') || msg.includes('ECONNREFUSED') || msg.includes('ENOTFOUND')) {
    return 'Could not connect to the Gemini API. Check your internet connection and try again.';
  }

  // Fallback: strip the SDK prefix for cleaner display
  const cleaned = msg
    .replace(/\[GoogleGenerativeAI Error\]:\s*/i, '')
    .replace(/Error fetching from https:\/\/[^\s:]+:\s*/i, '')
    .slice(0, 200);

  return cleaned || 'An unexpected error occurred during generation. Please retry.';
}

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
    
    // Check if optional style is provided on step 1
    const { customStylePrompt } = req.body || {};
    const updateData = {
      executionStatus: 'RUNNING',
      stepStartedAt: new Date(),
      lastError: null
    };
    
    if (customStylePrompt && project.currentStep === 'CREATED') {
      updateData.stylePrompt = customStylePrompt;
    }
    
    // Lock the step
    db.update(projects).set(updateData).where(eq(projects.id, project.id)).run();
    
    // Execute async background worker immediately without awaiting
    runPipelineStep(project.id);
    
    res.json({ success: true, message: 'Step started' });
    
  } catch (error) {
    console.error('Error starting step:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /projects/:id/reset: Reset a failed or stuck step so user can retry
router.post('/:id/reset', (req, res) => {
  try {
    const project = db.select().from(projects).where(eq(projects.id, req.params.id)).get();
    if (!project || project.userEmail !== req.userEmail) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    if (project.executionStatus !== 'FAILED' && project.executionStatus !== 'RUNNING') {
      return res.status(400).json({ error: 'Step is not in a failed or stuck state.' });
    }
    
    db.update(projects).set({
      executionStatus: 'IDLE',
      lastError: null,
      stepStartedAt: null
    }).where(eq(projects.id, project.id)).run();
    
    const updated = db.select().from(projects).where(eq(projects.id, project.id)).get();
    res.json({
      ...updated,
      characters: updated.characters ? JSON.parse(updated.characters) : [],
      chapters: updated.chapters ? JSON.parse(updated.chapters) : []
    });
  } catch (error) {
    console.error('Error resetting step:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
