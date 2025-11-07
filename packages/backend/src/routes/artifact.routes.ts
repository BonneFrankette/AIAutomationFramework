import express from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';
import { ArtifactService } from '../services/artifact.service';
import { AppError } from '../middleware/error.middleware';

export const artifactRouter = express.Router();
const artifactService = new ArtifactService();

// Initialize artifact service
artifactService.initialize().catch(console.error);

// Apply authentication to all routes
artifactRouter.use(authenticate);

/**
 * GET /api/artifacts/executions/:executionId
 * Get all artifacts for an execution
 */
artifactRouter.get('/executions/:executionId', async (req: AuthRequest, res, next) => {
  try {
    const { executionId } = req.params;

    const artifacts = await artifactService.getExecutionArtifacts(executionId, req.user!.id);

    res.status(200).json({
      success: true,
      data: artifacts,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/artifacts/:artifactId
 * Get artifact details
 */
artifactRouter.get('/:artifactId', async (req: AuthRequest, res, next) => {
  try {
    const { artifactId } = req.params;

    const artifact = await artifactService.getArtifact(artifactId, req.user!.id);

    res.status(200).json({
      success: true,
      data: artifact,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/artifacts/:artifactId/download
 * Download artifact file
 */
artifactRouter.get('/:artifactId/download', async (req: AuthRequest, res, next) => {
  try {
    const { artifactId } = req.params;

    const { path, fileName } = await artifactService.getArtifactFile(artifactId, req.user!.id);

    res.download(path, fileName);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/artifacts/:artifactId
 * Delete artifact
 */
artifactRouter.delete('/:artifactId', async (req: AuthRequest, res, next) => {
  try {
    const { artifactId } = req.params;

    await artifactService.deleteArtifact(artifactId, req.user!.id);

    res.status(200).json({
      success: true,
      message: 'Artifact deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/artifacts/executions/:executionId
 * Delete all artifacts for an execution
 */
artifactRouter.delete('/executions/:executionId', async (req: AuthRequest, res, next) => {
  try {
    const { executionId } = req.params;

    const count = await artifactService.deleteExecutionArtifacts(executionId, req.user!.id);

    res.status(200).json({
      success: true,
      message: `${count} artifact(s) deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/artifacts/stats
 * Get storage statistics for user
 */
artifactRouter.get('/stats', async (req: AuthRequest, res, next) => {
  try {
    const stats = await artifactService.getStorageStats(req.user!.id);

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
});
