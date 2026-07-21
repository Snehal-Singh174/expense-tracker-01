import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Signup from '../pages/Signup';
import { AuthProvider } from '../context/AuthContext';

vi.mock('../lib/api', () => ({
  apiFetch: vi.fn(),
}));

import { apiFetch } from '../lib/api';

function renderSignup() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Signup />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Signup page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    apiFetch.mockImplementation((path) => {
      if (path === '/api/auth/me') {
        return Promise.resolve({ ok: false, status: 401 });
      }
      return Promise.resolve({ ok: false, status: 500 });
    });
  });

  it('shows error when name is empty', async () => {
    renderSignup();
    await waitFor(() => expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });
  });

  it('shows error for invalid email', async () => {
    renderSignup();
    await waitFor(() => expect(screen.getByLabelText(/^name/i)).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'bad' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'password123' } });
    fireEvent.change(screen.getByLabelText(/confirm/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    });
  });

  it('shows error when passwords do not match', async () => {
    renderSignup();
    await waitFor(() => expect(screen.getByLabelText(/^name/i)).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'Test User' } });
    fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'test@test.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'password123' } });
    fireEvent.change(screen.getByLabelText(/confirm/i), { target: { value: 'different' } });
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    });
  });

  it('shows error when password is too short', async () => {
    renderSignup();
    await waitFor(() => expect(screen.getByLabelText(/^name/i)).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'Test' } });
    fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'test@test.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'short' } });
    fireEvent.change(screen.getByLabelText(/confirm/i), { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    });
  });

  it('shows API error for duplicate email (409)', async () => {
    apiFetch.mockImplementation((path, options) => {
      if (path === '/api/auth/me') {
        return Promise.resolve({ ok: false, status: 401 });
      }
      if (path === '/api/auth/register') {
        return Promise.resolve({
          ok: false,
          status: 409,
          json: () => Promise.resolve({ message: 'Email already registered' }),
        });
      }
      return Promise.resolve({ ok: false, status: 500 });
    });

    renderSignup();
    await waitFor(() => expect(screen.getByLabelText(/^name/i)).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: 'Test' } });
    fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: 'test@test.com' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'password123' } });
    fireEvent.change(screen.getByLabelText(/confirm/i), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText('Email already registered')).toBeInTheDocument();
    });
  });

  it('renders login link', async () => {
    renderSignup();
    await waitFor(() => {
      expect(screen.getByText(/log in/i)).toBeInTheDocument();
    });
  });
});
