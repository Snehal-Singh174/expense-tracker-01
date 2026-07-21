import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import Joi from 'joi';
import { User } from '../models';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { toCamelCase } from '../utils/camelCase';
import { validateBody } from '../middleware/validate';
import { authMiddleware, generateToken, AuthRequest } from '../middleware/auth';

const router = Router();

const registerSchema = Joi.object({
  email: Joi.string().email().max(255).required(),
  password: Joi.string().min(8).max(128).required(),
  name: Joi.string().min(1).max(100).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

/**
 * POST /api/auth/register — Create a new user account
 */
router.post(
  '/register',
  validateBody(registerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email, password, name } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, password_hash, name });

    const token = generateToken({ id: user.id, email: user.email, name: user.name });

    res.status(201).json(toCamelCase({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        created_at: user.created_at,
      },
    }));
  })
);

/**
 * POST /api/auth/login — Authenticate with email and password
 */
router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const user = await User.scope('withPassword').findOne({ where: { email } });
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const token = generateToken({ id: user.id, email: user.email, name: user.name });

    res.json(toCamelCase({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        created_at: user.created_at,
      },
    }));
  })
);

/**
 * GET /api/auth/me — Get current authenticated user info
 */
router.get(
  '/me',
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await User.findByPk(req.user!.id);
    if (!user) {
      throw new AppError('User not found', 401, 'UNAUTHORIZED');
    }

    res.json(toCamelCase({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        created_at: user.created_at,
      },
    }));
  })
);

/**
 * POST /api/auth/logout — Client-side token invalidation (stateless JWT)
 * Returns success; client must discard the token.
 */
router.post(
  '/logout',
  authMiddleware,
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    // JWT is stateless — client discards the token
    res.json({ message: 'Logged out successfully' });
  })
);

export default router;
