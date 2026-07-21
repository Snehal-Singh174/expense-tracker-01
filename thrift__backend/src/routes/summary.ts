import { Router, Response } from 'express';
import Joi from 'joi';
import { Op, fn, col, literal } from 'sequelize';
import { Expense } from '../models';
import { asyncHandler } from '../utils/asyncHandler';
import { validateQuery } from '../middleware/validate';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { toCamelCase } from '../utils/camelCase';

const router = Router();

router.use(authMiddleware);

const monthQuerySchema = Joi.object({
  month: Joi.string().pattern(/^\d{4}-\d{2}$/).required(),
});

/**
 * GET /api/expenses/summary?month=YYYY-MM
 * Returns total spent and per-category breakdown with percentages.
 */
router.get(
  '/summary',
  validateQuery(monthQuerySchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { month } = req.query as { month: string };
    const [year, monthNum] = month.split('-').map(Number);

    const startDate = new Date(year, monthNum - 1, 1).toISOString().split('T')[0];
    const endDate = new Date(year, monthNum, 0).toISOString().split('T')[0];

    const categoryResults = await Expense.findAll({
      attributes: [
        'category',
        [fn('SUM', col('amount')), 'total'],
      ],
      where: {
        user_id: req.user!.id,
        date: { [Op.between]: [startDate, endDate] },
      },
      group: ['category'],
      raw: true,
    }) as unknown as Array<{ category: string; total: string }>;

    const totalSpent = categoryResults.reduce(
      (sum, row) => sum + parseFloat(row.total || '0'),
      0
    );

    const categories = categoryResults.map((row) => ({
      category: row.category,
      amount: parseFloat(row.total),
      percentage: totalSpent > 0
        ? Math.round((parseFloat(row.total) / totalSpent) * 10000) / 100
        : 0,
    }));

    // Sort by amount descending
    categories.sort((a, b) => b.amount - a.amount);

    res.json({
      month,
      totalSpent: Math.round(totalSpent * 100) / 100,
      categories,
    });
  })
);

/**
 * GET /api/expenses/export?month=YYYY-MM
 * Returns a CSV file of all expenses for the given month.
 */
router.get(
  '/export',
  validateQuery(monthQuerySchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { month } = req.query as { month: string };
    const [year, monthNum] = month.split('-').map(Number);

    const startDate = new Date(year, monthNum - 1, 1).toISOString().split('T')[0];
    const endDate = new Date(year, monthNum, 0).toISOString().split('T')[0];

    const expenses = await Expense.findAll({
      where: {
        user_id: req.user!.id,
        date: { [Op.between]: [startDate, endDate] },
      },
      order: [['date', 'ASC']],
      raw: true,
    });

    // Build CSV
    const header = 'Date,Description,Category,Amount';
    const rows = expenses.map((e: any) => {
      const description = `"${(e.description || '').replace(/"/g, '""')}"`;
      return `${e.date},${description},${e.category},${e.amount}`;
    });

    const csv = [header, ...rows].join('\n');
    const filename = `expenses-${month}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  })
);

export default router;
