import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../utils/database';
import { AppError } from '../middleware/error-handler';
import { apiLimiter } from '../middleware/rate-limit';
import {
  createProjectSchema,
  updateProjectSchema,
} from '../validators/project.validator';

export const projectRouter = Router();

projectRouter.use(authenticate);
projectRouter.use(apiLimiter);

projectRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      where: { createdBy: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: { testPlans: true },
        },
      },
    });

    res.json({ projects });
  } catch (error) {
    next(error);
  }
});

projectRouter.post('/', async (req: AuthRequest, res, next) => {
  try {
    const { error, value } = createProjectSchema.validate(req.body);
    if (error) {
      throw new AppError(400, error.details[0]?.message || 'Validation error');
    }

    const project = await prisma.project.create({
      data: {
        ...value,
        settings: value.settings || {},
        createdBy: req.user!.id,
      },
    });

    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
});

projectRouter.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        testPlans: {
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    if (project.createdBy !== req.user!.id) {
      throw new AppError(403, 'Access denied');
    }

    res.json({ project });
  } catch (error) {
    next(error);
  }
});

projectRouter.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { error, value } = updateProjectSchema.validate(req.body);
    if (error) {
      throw new AppError(400, error.details[0]?.message || 'Validation error');
    }

    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
    });

    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    if (project.createdBy !== req.user!.id) {
      throw new AppError(403, 'Access denied');
    }

    const updated = await prisma.project.update({
      where: { id: req.params.id },
      data: value,
    });

    res.json({ project: updated });
  } catch (error) {
    next(error);
  }
});

projectRouter.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
    });

    if (!project) {
      throw new AppError(404, 'Project not found');
    }

    if (project.createdBy !== req.user!.id) {
      throw new AppError(403, 'Access denied');
    }

    await prisma.project.delete({
      where: { id: req.params.id },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
