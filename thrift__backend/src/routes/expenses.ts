import { Router, Response } from 'express';
import Joi from 'joi';
import { Op } from 'sequelize';
import { Expense, VALID_CATEGORIES } from '../models';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { toCamelCase } from '../utils/camelCase';
import { validateBody, validateQuery } from '../middleware/validate';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// All expense routes require authentication
router.use(authMiddleware);

const createExpenseSchema = Joi.object({
  amount: Joi.number().positive().precision(2).max(99999999.99).required(),
  date: Joi.string().isoDate().required(),
  description: Joi.string().min(1).max(500).required(),
  category: Joi.string().valid(...VALID_CATEGORIES).required(),
});

const updateExpenseSchema = Joi.object({
  amount: Joi.number().positive().precision(2).max(99999999.99),
  date: Joi.string().isoDate(),
  description: Joi.string().min(1).max(500),
  category: Joi.string().valid(...VALID_CATEGORIES),
}).min(1);

const listExpensesQuerySchema = Joi.object({
  month: Joi.string().pattern(/^\d{4}-\d{2}$/).required(),
});

/**
 * GET /api/expenses?month=YYYY-MM — List expenses for a month
 */
router.get(
  '/',
  validateQuery(listExpensesQuerySchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { month } = req.query as { month: string };
    const [year, monthNum] = month.split('-').map(Number);

    const startDate = new Date(year, monthNum - 1, 1);
    const endDate = new Date(year, monthNum, 0); // last day of month

    const startStr = startDate.toISOString().split('T')[0];
    const endStr = endDate.toISOString().split('T')[0];

    const expenses = await Expense.findAll({
      where: {
        user_id: req.user!.id,
        date: {
          [Op.between]: [startStr, endStr],
        },
      },
      order: [['date', 'DESC'], ['created_at', 'DESC']],
    });

    const mapped = expenses.map((e) => {
      const raw = e.get({ plain: true });
      return toCamelCase(raw);
    });

    res.json({ expenses: mapped });
  })
);

/**
 * POST /api/expenses — Create a new expense
 */
router.post(
  '/',
  validateBody(createExpenseSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { amount, date, description, category } = req.body;

    const expense = await Expense.create({
      user_id: req.user!.id,
      amount,
      date,
      description,
      category,
    });

    const raw = expense.get({ plain: true });
    res.status(201).json({ expense: toCamelCase(raw) });
  })
);

/**
 * PUT /api/expenses/:id — Update an expense (owner only)
 */
router.put(
  '/:id',
  validateBody(updateExpenseSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const expense = await Expense.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
    });

    if (!expense) {
      throw new AppError('Expense not found', 404, 'NOT_FOUND');
    }

    const { amount, date, description, category } = req.body;

    await expense.update({
      ...(amount !== undefined && { amount }),
      ...(date !== undefined && { date }),
      ...(description !== undefined && { description }),
      ...(category !== undefined && { category }),
    });

    const raw = expense.get({ plain: true });
    res.json({ expense: toCamelCase(raw) });
  })
);

/**
 * DELETE /api/expenses/:id — Delete an expense (owner only)
 */
router.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const expense = await Expense.findOne({
      where: { id: req.params.id, user_id: req.user!.id },
    });

    if (!expense) {
      throw new AppError('Expense not found', 404, 'NOT_FOUND');
    }

    await expense.destroy();
    res.status(204).send();
  })
);

export default router;
