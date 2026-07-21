import bcrypt from 'bcrypt';
import { User, Expense } from '../models';

/**
 * Startup seed function. Runs on EVERY boot after DB connection.
 * Uses findOrCreate/upsert to be idempotent.
 * Returns true if seeding succeeded, false if any error occurred.
 */
export async function runSeed(): Promise<boolean> {
  let success = true;

  // --- Demo Users ---
  try {
    const passwordHash = await bcrypt.hash('password123', 10);
    const [user, created] = await User.findOrCreate({
      where: { email: 'demo@thrift.app' },
      defaults: {
        email: 'demo@thrift.app',
        password_hash: passwordHash,
        name: 'Demo User',
      },
    });
    if (created) {
      console.log('[SEED] Created demo user: demo@thrift.app');
    } else {
      console.log('[SEED] Demo user already exists: demo@thrift.app');
    }

    // --- Sample Expenses ---
    await seedExpenses(user.id);
  } catch (err: any) {
    console.error('[SEED] Failed to seed demo user:', err.message);
    success = false;
  }

  return success;
}

async function seedExpenses(userId: string): Promise<void> {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const day = (d: number) => `${currentMonth}-${String(d).padStart(2, '0')}`;

  const sampleExpenses = [
    { description: 'Weekly groceries', amount: 85.50, date: day(1), category: 'Food' },
    { description: 'Uber to office', amount: 12.75, date: day(3), category: 'Transport' },
    { description: 'Electric bill', amount: 95.00, date: day(5), category: 'Utilities' },
    { description: 'Netflix subscription', amount: 15.99, date: day(7), category: 'Entertainment' },
    { description: 'Gym membership', amount: 50.00, date: day(10), category: 'Health' },
    { description: 'Coffee and snacks', amount: 23.40, date: day(12), category: 'Food' },
    { description: 'Bus monthly pass', amount: 65.00, date: day(14), category: 'Transport' },
    { description: 'Internet bill', amount: 59.99, date: day(15), category: 'Utilities' },
  ];

  for (const expense of sampleExpenses) {
    try {
      const [, created] = await Expense.findOrCreate({
        where: {
          user_id: userId,
          description: expense.description,
          date: expense.date,
        },
        defaults: {
          user_id: userId,
          ...expense,
        } as any,
      });
      if (created) {
        console.log(`[SEED] Created expense: ${expense.description}`);
      }
    } catch (err: any) {
      console.error(`[SEED] Failed to seed expense "${expense.description}":`, err.message);
    }
  }
}
