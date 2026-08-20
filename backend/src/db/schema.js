import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  email: text('email').primaryKey(),
  name: text('name').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const projects = sqliteTable('projects', {
  id: text('id').primaryKey(),
  userEmail: text('user_email').notNull().references(() => users.email),
  title: text('title').notNull(),
  bookText: text('book_text').notNull(),
  
  // Pipeline state
  currentStep: text('current_step', { enum: ['CREATED', 'STYLE_SET', 'CHARACTERS_GENERATED', 'PORTRAITS_GENERATED', 'CHAPTERS_GENERATED', 'DONE'] }).notNull().default('CREATED'),
  executionStatus: text('execution_status', { enum: ['IDLE', 'RUNNING', 'FAILED'] }).notNull().default('IDLE'),
  stepStartedAt: integer('step_started_at', { mode: 'timestamp' }),
  lastError: text('last_error'),
  
  // Data generated
  geminiFileUri: text('gemini_file_uri'),
  stylePrompt: text('style_prompt'),
  characters: text('characters', { mode: 'json' }), // Array of character objects
  chapters: text('chapters', { mode: 'json' }), // Array of chapter objects
});
