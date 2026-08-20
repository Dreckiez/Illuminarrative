import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AuthScreen } from '../components/studio/AuthScreen';

describe('AuthScreen', () => {
  it('renders correctly', () => {
    render(<AuthScreen onSignIn={vi.fn()} />);
    expect(screen.getByText('IllumiNarrative')).toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email address/i)).toBeInTheDocument();
  });

  it('shows validation errors if fields are empty', async () => {
    render(<AuthScreen onSignIn={vi.fn()} />);
    const button = screen.getByRole('button', { name: /Enter the studio/i });
    
    fireEvent.click(button);
    
    expect(await screen.findByText(/Please enter your full name/i)).toBeInTheDocument();
    expect(await screen.findByText(/Enter a valid email address/i)).toBeInTheDocument();
  });

  it('calls onSignIn when valid data is submitted', async () => {
    const mockSignIn = vi.fn();
    render(<AuthScreen onSignIn={mockSignIn} />);
    
    const nameInput = screen.getByLabelText(/Full name/i);
    const emailInput = screen.getByLabelText(/Email address/i);
    const button = screen.getByRole('button', { name: /Enter the studio/i });

    fireEvent.change(nameInput, { target: { value: 'Test User' } });
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.click(button);

    // Give the async submit function a tick to run
    await vi.waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('Test User', 'test@example.com');
    });
  });
});
