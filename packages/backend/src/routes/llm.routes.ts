import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';

export const llmRouter = Router();

llmRouter.use(authenticate);

llmRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    res.json({ message: 'LLM routes - to be implemented' });
  } catch (error) {
    next(error);
  }
});
