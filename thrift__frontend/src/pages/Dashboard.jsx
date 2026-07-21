import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { Download, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { apiFetch } from '../lib/api';
import MonthSelector from '../components/MonthSelector';

/** Category color map for chart consistency */
const CATEGORY_COLORS = {
  Food: '#E8853D',
  Transport: '#3B7DD8',
  Utilities: '#22A85B',
  Entertainment: '#9333EA',
  Health: '#EC4899',
  Other: '#6B7280',
};

/**
 * Dashboard page showing monthly spending summary,
 * category breakdown chart, and CSV export.
 */
export default function Dashboard() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [chartType, setChartType] = useState('pie');

  const monthStr = format(currentMonth, 'yyyy-MM');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/expenses/summary?month=${monthStr}`);
      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = '/login';
          return;
        }
        throw new Error('Failed to load dashboard data');
      }
      const data = await res.json();
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [monthStr]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await apiFetch(`/api/expenses/export?month=${monthStr}`);
      if (!res.ok) throw new Error('Export failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses-${monthStr}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const chartData = summary?.categories?.map((cat) => ({
    name: cat.category,
    value: cat.amount,
    percentage: cat.percentage,
    color: CATEGORY_COLORS[cat.category] || CATEGORY_COLORS.Other,
  })) || [];

  // Loading state
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <MonthSelector currentMonth={currentMonth} onChange={setCurrentMonth} />
        </div>
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-secondary" />
        </div>
      </div>
    );
  }

  // Error state
  if (error && !summary) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <MonthSelector currentMonth={currentMonth} onChange={setCurrentMonth} />
        </div>
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle size={32} className="text-error mb-3" />
          <p className="text-foreground font-medium mb-2">{error}</p>
          <button onClick={fetchSummary} className="btn btn-outline mt-2">
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const isEmpty = !summary || summary.totalSpent === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <MonthSelector currentMonth={currentMonth} onChange={setCurrentMonth} />
        <button
          onClick={handleExport}
          disabled={exporting || isEmpty}
          className="btn btn-outline text-sm"
        >
          {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          Export CSV
        </button>
      </div>

      {/* Error toast */}
      {error && summary && (
        <div className="p-3 rounded-md bg-errorBackground text-error text-sm" role="alert">
          {error}
        </div>
      )}

      {/* Total Spent */}
      <div className="card">
        <p className="text-sm text-muted-foreground font-medium mb-1">Total Spent</p>
        <p className="text-3xl font-bold text-foreground font-mono">
          ${(summary?.totalSpent || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
      </div>

      {isEmpty ? (
        /* Empty state */
        <div className="card text-center py-12">
          <p className="text-muted-foreground">
            No expenses recorded for this month.
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Start tracking on the Expenses page.
          </p>
        </div>
      ) : (
        <>
          {/* Chart */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-foreground">Spending by Category</h2>
              <div className="flex gap-1 bg-muted rounded-md p-0.5">
                <button
                  onClick={() => setChartType('pie')}
                  className={`px-3 py-1 text-xs rounded font-medium transition-colors ${
                    chartType === 'pie' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground'
                  }`}
                >
                  Pie
                </button>
                <button
                  onClick={() => setChartType('bar')}
                  className={`px-3 py-1 text-xs rounded font-medium transition-colors ${
                    chartType === 'bar' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground'
                  }`}
                >
                  Bar
                </button>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'pie' ? (
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      dataKey="value"
                      paddingAngle={2}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`$${Number(value).toFixed(2)}`, 'Amount']}
                      contentStyle={{ borderRadius: '8px', border: '1px solid var(--color-border)', fontSize: '12px' }}
                    />
                  </PieChart>
                ) : (
                  <BarChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(value) => [`$${Number(value).toFixed(2)}`, 'Amount']}
                      contentStyle={{ borderRadius: '8px', border: '1px solid var(--color-border)', fontSize: '12px' }}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="card">
            <h2 className="text-sm font-semibold text-foreground mb-4">Category Breakdown</h2>
            <div className="space-y-3">
              {summary.categories.map((cat) => (
                <div key={cat.category} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: CATEGORY_COLORS[cat.category] || CATEGORY_COLORS.Other }}
                    />
                    <span className="text-sm text-foreground">{cat.category}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-mono font-medium text-foreground">
                      ${cat.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs text-muted-foreground w-12 text-right">
                      {cat.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
