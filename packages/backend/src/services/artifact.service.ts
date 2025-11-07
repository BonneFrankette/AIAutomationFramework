import * as fs from 'fs/promises';
import * as path from 'path';
import { AppError } from '../middleware/error.middleware';
import { prisma } from '../config/database';

export interface ArtifactUpload {
  executionId: string;
  type: 'screenshot' | 'video' | 'log' | 'report' | 'trace';
  fileName: string;
  filePath: string;
  size: number;
  metadata?: Record<string, any>;
}

export interface ArtifactResponse {
  id: string;
  executionId: string;
  type: string;
  fileName: string;
  url: string;
  size: number;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export class ArtifactService {
  private readonly baseDir: string;
  private readonly maxFileSize: number = 50 * 1024 * 1024; // 50MB

  constructor() {
    this.baseDir = process.env.ARTIFACTS_DIR || './test-artifacts';
  }

  async initialize(): Promise<void> {
    await fs.mkdir(this.baseDir, { recursive: true });
    await fs.mkdir(path.join(this.baseDir, 'screenshots'), { recursive: true });
    await fs.mkdir(path.join(this.baseDir, 'videos'), { recursive: true });
    await fs.mkdir(path.join(this.baseDir, 'logs'), { recursive: true });
    await fs.mkdir(path.join(this.baseDir, 'reports'), { recursive: true });
    await fs.mkdir(path.join(this.baseDir, 'traces'), { recursive: true });
  }

  async saveArtifact(artifact: ArtifactUpload, userId: string): Promise<ArtifactResponse> {
    // Verify execution access
    const execution = await prisma.testExecution.findFirst({
      where: {
        id: artifact.executionId,
        createdBy: userId,
      },
    });

    if (!execution) {
      throw new AppError(404, 'Execution not found or access denied');
    }

    // Check file size
    if (artifact.size > this.maxFileSize) {
      throw new AppError(400, `File size exceeds maximum allowed size of ${this.maxFileSize / 1024 / 1024}MB`);
    }

    // Sanitize file name
    const sanitizedFileName = this.sanitizeFileName(artifact.fileName);
    const destDir = path.join(this.baseDir, artifact.type, artifact.executionId);
    const destPath = path.join(destDir, sanitizedFileName);

    // Ensure destination directory exists
    await fs.mkdir(destDir, { recursive: true });

    // Copy file to artifacts directory
    await fs.copyFile(artifact.filePath, destPath);

    // Save artifact metadata to database
    const savedArtifact = await prisma.artifact.create({
      data: {
        executionId: artifact.executionId,
        type: artifact.type,
        fileName: sanitizedFileName,
        path: destPath,
        size: artifact.size,
        metadata: artifact.metadata || {},
      },
    });

    return {
      id: savedArtifact.id,
      executionId: savedArtifact.executionId,
      type: savedArtifact.type,
      fileName: savedArtifact.fileName,
      url: `/api/artifacts/${savedArtifact.id}/download`,
      size: savedArtifact.size,
      metadata: savedArtifact.metadata as Record<string, any>,
      createdAt: savedArtifact.createdAt,
    };
  }

  async getArtifact(artifactId: string, userId: string): Promise<ArtifactResponse> {
    const artifact = await prisma.artifact.findFirst({
      where: {
        id: artifactId,
      },
      include: {
        execution: {
          select: {
            createdBy: true,
          },
        },
      },
    });

    if (!artifact) {
      throw new AppError(404, 'Artifact not found');
    }

    if (artifact.execution.createdBy !== userId) {
      throw new AppError(403, 'Access denied');
    }

    return {
      id: artifact.id,
      executionId: artifact.executionId,
      type: artifact.type,
      fileName: artifact.fileName,
      url: `/api/artifacts/${artifact.id}/download`,
      size: artifact.size,
      metadata: artifact.metadata as Record<string, any>,
      createdAt: artifact.createdAt,
    };
  }

  async getArtifactFile(artifactId: string, userId: string): Promise<{ path: string; fileName: string }> {
    const artifact = await prisma.artifact.findFirst({
      where: {
        id: artifactId,
      },
      include: {
        execution: {
          select: {
            createdBy: true,
          },
        },
      },
    });

    if (!artifact) {
      throw new AppError(404, 'Artifact not found');
    }

    if (artifact.execution.createdBy !== userId) {
      throw new AppError(403, 'Access denied');
    }

    // Check if file exists
    try {
      await fs.access(artifact.path);
    } catch {
      throw new AppError(404, 'Artifact file not found on disk');
    }

    return {
      path: artifact.path,
      fileName: artifact.fileName,
    };
  }

  async getExecutionArtifacts(executionId: string, userId: string): Promise<ArtifactResponse[]> {
    // Verify access
    const execution = await prisma.testExecution.findFirst({
      where: {
        id: executionId,
        createdBy: userId,
      },
    });

    if (!execution) {
      throw new AppError(404, 'Execution not found or access denied');
    }

    const artifacts = await prisma.artifact.findMany({
      where: {
        executionId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return artifacts.map((artifact) => ({
      id: artifact.id,
      executionId: artifact.executionId,
      type: artifact.type,
      fileName: artifact.fileName,
      url: `/api/artifacts/${artifact.id}/download`,
      size: artifact.size,
      metadata: artifact.metadata as Record<string, any>,
      createdAt: artifact.createdAt,
    }));
  }

  async deleteArtifact(artifactId: string, userId: string): Promise<void> {
    const artifact = await prisma.artifact.findFirst({
      where: {
        id: artifactId,
      },
      include: {
        execution: {
          select: {
            createdBy: true,
          },
        },
      },
    });

    if (!artifact) {
      throw new AppError(404, 'Artifact not found');
    }

    if (artifact.execution.createdBy !== userId) {
      throw new AppError(403, 'Access denied');
    }

    // Delete file from disk
    try {
      await fs.unlink(artifact.path);
    } catch (error) {
      // File might already be deleted, log but don't fail
      console.warn(`Failed to delete artifact file: ${artifact.path}`, error);
    }

    // Delete from database
    await prisma.artifact.delete({
      where: {
        id: artifactId,
      },
    });
  }

  async deleteExecutionArtifacts(executionId: string, userId: string): Promise<number> {
    // Verify access
    const execution = await prisma.testExecution.findFirst({
      where: {
        id: executionId,
        createdBy: userId,
      },
    });

    if (!execution) {
      throw new AppError(404, 'Execution not found or access denied');
    }

    const artifacts = await prisma.artifact.findMany({
      where: {
        executionId,
      },
    });

    // Delete files
    for (const artifact of artifacts) {
      try {
        await fs.unlink(artifact.path);
      } catch (error) {
        console.warn(`Failed to delete artifact file: ${artifact.path}`, error);
      }
    }

    // Delete from database
    const result = await prisma.artifact.deleteMany({
      where: {
        executionId,
      },
    });

    return result.count;
  }

  async cleanupOldArtifacts(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const artifacts = await prisma.artifact.findMany({
      where: {
        createdAt: {
          lt: cutoffDate,
        },
      },
    });

    let deletedCount = 0;

    for (const artifact of artifacts) {
      try {
        await fs.unlink(artifact.path);
        await prisma.artifact.delete({
          where: {
            id: artifact.id,
          },
        });
        deletedCount++;
      } catch (error) {
        console.warn(`Failed to cleanup artifact ${artifact.id}:`, error);
      }
    }

    return deletedCount;
  }

  private sanitizeFileName(fileName: string): string {
    // Remove any path traversal attempts and special characters
    return fileName
      .replace(/\.\./g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .substring(0, 255);
  }

  async getStorageStats(userId: string): Promise<{
    totalSize: number;
    artifactCount: number;
    byType: Record<string, { count: number; size: number }>;
  }> {
    const artifacts = await prisma.artifact.findMany({
      where: {
        execution: {
          createdBy: userId,
        },
      },
    });

    const stats = {
      totalSize: 0,
      artifactCount: artifacts.length,
      byType: {} as Record<string, { count: number; size: number }>,
    };

    for (const artifact of artifacts) {
      stats.totalSize += artifact.size;

      if (!stats.byType[artifact.type]) {
        stats.byType[artifact.type] = { count: 0, size: 0 };
      }

      stats.byType[artifact.type].count++;
      stats.byType[artifact.type].size += artifact.size;
    }

    return stats;
  }
}
