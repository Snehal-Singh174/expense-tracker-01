import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dashboard from '../pages/Dashboard';
import { AuthProvider } from '../context/AuthContext';

vi.mock('../lib/api', () => ({
  apiFetch: vi.fn(),
}));

// Mock recharts to avoid jsdom SVG issues
vi.mock('recharts', () => ({
  PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
  Pie: () => null,
  Cell: () => null,
  BarChart: ({ children }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
}));

import { apiFetch } from '../lib/api';

const mockSummary = {
  month: '2026-07',
  totalSpent: 1234.56,
  categories: [
    { category: 'Food', amount: 450, percentage: 36.44 },
    { category: 'Transport', amount: 200, percentage: 16.2 },
    { category: 'Utilities', amount: 180, percentage: 14.58 },
  ],
};

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Dashboard page', () => {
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
      if (path.startsWith('/api/expenses/summary')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockSummary),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
  });

  it('shows loading state initially', () => {
    renderDashboard();
    // The loading spinner should appear briefly
    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('displays total spent after loading', async () => {
    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('$1,234.56')).toBeInTheDocument();
    });
  });

  it('displays category breakdown', async () => {
    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('Food')).toBeInTheDocument();
      expect(screen.getByText('Transport')).toBeInTheDocument();
      expect(screen.getByText('Utilities')).toBeInTheDocument();
    });
  });

  it('shows error state on API failure', async () => {
    apiFetch.mockImplementation((path) => {
      if (path === '/api/auth/me') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ user: { id: '1', email: 'test@test.com', name: 'Test' } }),
        });
      }
      if (path.startsWith('/api/expenses/summary')) {
        return Promise.resolve({ ok: false, status: 500 });
      }
      return Promise.resolve({ ok: true });
    });

    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('Failed to load dashboard data')).toBeInTheDocument();
    });
    expect(screen.getByText('Retry')).toBeInTheDocument();
  });

  it('shows empty state when totalSpent is 0', async () => {
    apiFetch.mockImplementation((path) => {
      if (path === '/api/auth/me') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ user: { id: '1', email: 'test@test.com', name: 'Test' } }),
        });
      }
      if (path.startsWith('/api/expenses/summary')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ month: '2026-07', totalSpent: 0, categories: [] }),
        });
      }
      return Promise.resolve({ ok: true });
    });

    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('No expenses recorded for this month.')).toBeInTheDocument();
    });
  });

  it('renders Export CSV button', async () => {
    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('$1,234.56')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
  });

  it('has Export CSV button disabled when empty', async () => {
    apiFetch.mockImplementation((path) => {
      if (path === '/api/auth/me') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ user: { id: '1', email: 'test@test.com', name: 'Test' } }),
        });
      }
      if (path.startsWith('/api/expenses/summary')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ month: '2026-07', totalSpent: 0, categories: [] }),
        });
      }
      return Promise.resolve({ ok: true });
    });

    renderDashboard();
    await waitFor(() => {
      expect(screen.getByText('No expenses recorded for this month.')).toBeInTheDocument();
    });

    const exportBtn = screen.getByRole('button', { name: /export csv/i });
    expect(exportBtn).toBeDisabled();
  });
});
