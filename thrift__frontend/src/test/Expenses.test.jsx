import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Expenses from '../pages/Expenses';
import { AuthProvider } from '../context/AuthContext';

vi.mock('../lib/api', () => ({
  apiFetch: vi.fn(),
}));

import { apiFetch } from '../lib/api';

const mockExpenses = [
  { id: '1', amount: '45.00', date: '2026-07-20', description: 'Groceries', category: 'Food', createdAt: '2026-07-20T10:00:00Z', updatedAt: '2026-07-20T10:00:00Z' },
  { id: '2', amount: '12.50', date: '2026-07-19', description: 'Uber ride', category: 'Transport', createdAt: '2026-07-19T10:00:00Z', updatedAt: '2026-07-19T10:00:00Z' },
];

function renderExpenses() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Expenses />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Expenses page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('thrift_token', 'test-token');
    apiFetch.mockImplementation((path) => {
      if (path === '/api/auth/me') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ user: { id: '1', email: 'test@test.com', name: 'Test' } }),
        });
      }
      if (path.startsWith('/api/expenses?month=')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ expenses: mockExpenses }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  it('displays expense table after loading', async () => {
    renderExpenses();
    await waitFor(() => {
      expect(screen.getByText('Groceries')).toBeInTheDocument();
      expect(screen.getByText('Uber ride')).toBeInTheDocument();
    });
  });

  it('shows empty state when no expenses', async () => {
    apiFetch.mockImplementation((path) => {
      if (path === '/api/auth/me') {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ user: { id: '1', email: 'test@test.com', name: 'Test' } }) });
      }
      if (path.startsWith('/api/expenses?month=')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ expenses: [] }) });
      }
      return Promise.resolve({ ok: true });
    });

    renderExpenses();
    await waitFor(() => {
      expect(screen.getByText('No expenses this month.')).toBeInTheDocument();
    });
  });

  it('shows error state on API failure', async () => {
    apiFetch.mockImplementation((path) => {
      if (path === '/api/auth/me') {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ user: { id: '1', email: 'test@test.com', name: 'Test' } }) });
      }
      if (path.startsWith('/api/expenses?month=')) {
        return Promise.resolve({ ok: false, status: 500 });
      }
      return Promise.resolve({ ok: true });
    });

    renderExpenses();
    await waitFor(() => {
      expect(screen.getByText('Failed to load expenses')).toBeInTheDocument();
    });
  });

  it('opens add modal when clicking Add Expense', async () => {
    renderExpenses();
    await waitFor(() => {
      expect(screen.getByText('Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /add expense/i }));

    await waitFor(() => {
      expect(screen.getByText('Add Expense', { selector: 'h2' })).toBeInTheDocument();
    });
  });

  it('shows validation errors in modal when submitting empty form', async () => {
    renderExpenses();
    await waitFor(() => {
      expect(screen.getByText('Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /add expense/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/amount/i)).toBeInTheDocument();
    });

    // Clear amount, leave description empty, don't select category
    fireEvent.change(screen.getByLabelText(/amount/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/description/i), { target: { value: '' } });

    // Submit the form
    const form = screen.getByLabelText(/amount/i).closest('form');
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText('Amount must be greater than 0')).toBeInTheDocument();
      expect(screen.getByText('Description is required')).toBeInTheDocument();
      expect(screen.getByText('Category is required')).toBeInTheDocument();
    });
  });

  it('opens delete confirmation dialog', async () => {
    renderExpenses();
    await waitFor(() => {
      expect(screen.getByText('Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Delete Groceries'));

    await waitFor(() => {
      expect(screen.getByText(/are you sure you want to delete/i)).toBeInTheDocument();
    });
  });

  it('cancels delete confirmation', async () => {
    renderExpenses();
    await waitFor(() => {
      expect(screen.getByText('Groceries')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Delete Groceries'));

    await waitFor(() => {
      expect(screen.getByText(/are you sure/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    await waitFor(() => {
      expect(screen.queryByText(/are you sure/i)).not.toBeInTheDocument();
    });
  });
});
