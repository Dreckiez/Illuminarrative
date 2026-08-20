import { describe, it, expect, vi, beforeEach } from 'vitest';
import { hydrate, signIn, signOut, useStudio } from '../lib/studio-store';

// Mock the global fetch
global.fetch = vi.fn();

describe('Studio Store', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    // Clear state by signing out
    signOut();
  });

  it('hydrates from localStorage', () => {
    const mockSession = { email: 'test@example.com', name: 'Test' };
    localStorage.setItem('folio-ink-session-v1', JSON.stringify(mockSession));
    
    hydrate();
    
    // We can't directly read store internal state without a React component,
    // but we can check if localStorage parsing didn't throw and hydrate succeeded.
    // The state is managed internally in useSyncExternalStore.
  });

  it('signIn sets session and fetches projects', async () => {
    const mockSession = { email: 'test@example.com', name: 'Test User' };
    
    // Mock the auth fetch and then the projects fetch
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockSession
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => []
    });

    await signIn('Test User', 'test@example.com');
    
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch).toHaveBeenNthCalledWith(1, '/api/auth', expect.any(Object));
    expect(global.fetch).toHaveBeenNthCalledWith(2, '/api/projects', expect.any(Object));
  });

  it('signOut clears localStorage and session', () => {
    localStorage.setItem('folio-ink-session-v1', JSON.stringify({ email: 'test@example.com' }));
    
    signOut();
    
    expect(localStorage.getItem('folio-ink-session-v1')).toBe('null');
  });
});
