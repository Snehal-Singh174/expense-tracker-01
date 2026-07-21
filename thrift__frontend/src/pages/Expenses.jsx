import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { Plus, Pencil, Trash2, Loader2, AlertCircle, RefreshCw, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import MonthSelector from '../components/MonthSelector';

const CATEGORIES = ['Food', 'Transport', 'Utilities', 'Entertainment', 'Health', 'Other'];

/**
 * Expenses page with table, add/edit modal, and delete confirmation.
 */
export default function Expenses() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState('');

  const monthStr = format(currentMonth, 'yyyy-MM');

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/expenses?month=${monthStr}`);
      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = '/login';
          return;
        }
        throw new Error('Failed to load expenses');
      }
      const data = await res.json();
      setExpenses(data.expenses || []);
    } catch (err) {
      setError(err.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [monthStr]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  // Toast auto-dismiss
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleAdd = () => {
    setEditingExpense(null);
    setModalOpen(true);
  };

  const handleEdit = (expense) => {
    setEditingExpense(expense);
    setModalOpen(true);
  };

  const handleDelete = (expense) => {
    setDeleteTarget(expense);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await apiFetch(`/api/expenses/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete expense');
      setExpenses((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      setToast('Failed to delete expense');
      setDeleteTarget(null);
    }
  };

  const handleSave = async (formData) => {
    try {
      if (editingExpense) {
        const res = await apiFetch(`/api/expenses/${editingExpense.id}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
        if (!res.ok) throw new Error('Failed to update expense');
        const data = await res.json();
        setExpenses((prev) => prev.map((e) => (e.id === editingExpense.id ? data.expense : e)));
      } else {
        const res = await apiFetch('/api/expenses', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        if (!res.ok) throw new Error('Failed to add expense');
        const data = await res.json();
        setExpenses((prev) => [data.expense, ...prev]);
      }
      setModalOpen(false);
      setEditingExpense(null);
    } catch (err) {
      throw err; // Let modal handle the error
    }
  };

  // Sort by date descending
  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <MonthSelector currentMonth={currentMonth} onChange={setCurrentMonth} />
        <button onClick={handleAdd} className="btn btn-primary text-sm">
          <Plus size={14} />
          Add Expense
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className="p-3 rounded-md bg-errorBackground text-error text-sm" role="alert">
          {toast}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={24} className="animate-spin text-secondary" />
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle size={32} className="text-error mb-3" />
          <p className="text-foreground font-medium mb-2">{error}</p>
          <button onClick={fetchExpenses} className="btn btn-outline mt-2">
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && expenses.length === 0 && (
        <div className="card text-center py-12">
          <p className="text-muted-foreground">No expenses this month.</p>
          <p className="text-sm text-muted-foreground mt-1">
            Click '+ Add Expense' to start tracking.
          </p>
        </div>
      )}

      {/* Table */}
      {!loading && !error && expenses.length > 0 && (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Description</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Category</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Amount</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedExpenses.map((expense) => (
                  <tr key={expense.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-foreground font-mono text-xs">
                      {format(new Date(expense.date), 'MMM dd')}
                    </td>
                    <td className="px-4 py-3 text-foreground max-w-[200px] truncate">
                      {expense.description}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2 py-0.5 text-xs font-medium rounded-full bg-muted text-muted-foreground">
                        {expense.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-foreground">
                      ${Number(expense.amount).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEdit(expense)}
                          className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                          aria-label={`Edit ${expense.description}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(expense)}
                          className="p-1.5 rounded hover:bg-errorBackground transition-colors text-muted-foreground hover:text-error"
                          aria-label={`Delete ${expense.description}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <ExpenseModal
          expense={editingExpense}
          onSave={handleSave}
          onClose={() => { setModalOpen(false); setEditingExpense(null); }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <DeleteDialog
          expense={deleteTarget}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

/**
 * Expense form modal for add/edit.
 */
function ExpenseModal({ expense, onSave, onClose }) {
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [date, setDate] = useState(expense ? expense.date : format(new Date(), 'yyyy-MM-dd'));
  const [description, setDescription] = useState(expense ? expense.description : '');
  const [category, setCategory] = useState(expense ? expense.category : '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState('');

  const validate = () => {
    const errs = {};
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      errs.amount = 'Amount must be greater than 0';
    }
    if (!date) {
      errs.date = 'Date is required';
    }
    if (!description.trim()) {
      errs.description = 'Description is required';
    } else if (description.length > 500) {
      errs.description = 'Description must be under 500 characters';
    }
    if (!category) {
      errs.category = 'Category is required';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setApiError('');

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    try {
      await onSave({
        amount: parseFloat(amount),
        date,
        description: description.trim(),
        category,
      });
    } catch (err) {
      setApiError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="absolute inset-0 bg-foreground/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-surface rounded-lg border border-border shadow-elevation-3 w-full max-w-md p-6 animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 id="modal-title" className="text-lg font-semibold text-foreground">
            {expense ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-muted" aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {apiError && (
          <div className="mb-4 p-3 rounded-md bg-errorBackground text-error text-sm" role="alert">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Amount */}
          <div className="mb-4">
            <label htmlFor="expense-amount" className="block text-sm font-medium text-foreground mb-1.5">
              Amount ($)
            </label>
            <input
              id="expense-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`input-field ${errors.amount ? 'border-error ring-1 ring-error' : ''}`}
              placeholder="0.00"
              disabled={saving}
            />
            {errors.amount && <p className="text-error text-xs mt-1">{errors.amount}</p>}
          </div>

          {/* Date */}
          <div className="mb-4">
            <label htmlFor="expense-date" className="block text-sm font-medium text-foreground mb-1.5">
              Date
            </label>
            <input
              id="expense-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`input-field ${errors.date ? 'border-error ring-1 ring-error' : ''}`}
              disabled={saving}
            />
            {errors.date && <p className="text-error text-xs mt-1">{errors.date}</p>}
          </div>

          {/* Description */}
          <div className="mb-4">
            <label htmlFor="expense-description" className="block text-sm font-medium text-foreground mb-1.5">
              Description
            </label>
            <input
              id="expense-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`input-field ${errors.description ? 'border-error ring-1 ring-error' : ''}`}
              placeholder="What did you spend on?"
              disabled={saving}
            />
            {errors.description && <p className="text-error text-xs mt-1">{errors.description}</p>}
          </div>

          {/* Category */}
          <div className="mb-6">
            <label htmlFor="expense-category" className="block text-sm font-medium text-foreground mb-1.5">
              Category
            </label>
            <select
              id="expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`input-field ${errors.category ? 'border-error ring-1 ring-error' : ''}`}
              disabled={saving}
            >
              <option value="">Select category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            {errors.category && <p className="text-error text-xs mt-1">{errors.category}</p>}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn btn-outline flex-1" disabled={saving}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">
              {saving ? <Loader2 size={14} className="animate-spin" /> : null}
              {expense ? 'Save Changes' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Delete confirmation dialog.
 */
function DeleteDialog({ expense, onConfirm, onCancel }) {
  const [deleting, setDeleting] = useState(false);

  const handleConfirm = async () => {
    setDeleting(true);
    await onConfirm();
    setDeleting(false);
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" role="dialog" aria-modal="true" aria-labelledby="delete-title">
      <div className="absolute inset-0 bg-foreground/30 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-surface rounded-lg border border-border shadow-elevation-3 w-full max-w-sm p-6 animate-scale-in">
        <h2 id="delete-title" className="text-lg font-semibold text-foreground mb-2">Delete Expense</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Are you sure you want to delete "{expense.description}"? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="btn btn-outline flex-1" disabled={deleting}>
            Cancel
          </button>
          <button onClick={handleConfirm} disabled={deleting} className="btn btn-destructive flex-1">
            {deleting ? <Loader2 size={14} className="animate-spin" /> : null}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
