import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProjectDetail from '../pages/ProjectDetail';
import * as store from '../lib/studio-store';
import { Project } from '../lib/studio-types';
import React from 'react';

// Mock the store hooks
vi.mock('../lib/studio-store', () => ({
  useStudio: vi.fn(),
  runStep: vi.fn(),
  resetStep: vi.fn(),
  fetchProjects: vi.fn(),
  signOut: vi.fn(),
  getHeaders: vi.fn()
}));

// Mock react-router-dom at the top level
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ id: 'test-123' }),
  };
});

const mockProject: Project = {
  id: 'test-123',
  title: 'Test Project',
  bookText: 'Once upon a time...',
  currentStep: 1,
  completedSteps: [],
  runningStep: null,
  error: null,
  createdAt: new Date().toISOString(),
  characters: [],
  portraits: [],
};

const mockSession = { email: 'test@example.com', name: 'Test' };

describe('ProjectDetail', () => {
  it('renders PipelineStepper with correct current step', () => {
    vi.mocked(store.useStudio).mockReturnValue({
      session: mockSession,
      projects: [mockProject],
      hydrated: true,
    });

    render(
      <BrowserRouter>
        <ProjectDetail />
      </BrowserRouter>
    );

    // Should render the title
    expect(screen.getByText('Test Project')).toBeDefined();

    // Should render the steps
    expect(screen.getAllByText('Style')).toBeDefined();
    expect(screen.getAllByText('Characters')).toBeDefined();
    expect(screen.getAllByText('Portraits')).toBeDefined();
    expect(screen.getAllByText('Chapters')).toBeDefined();
    expect(screen.getAllByText('Final Plate')).toBeDefined();

    // The start button should be visible
    expect(screen.getByText('Generate Style')).toBeDefined();
  });
});
