export function validateEnvironmentVariables(): void {
  const requiredVars = ['JWT_SECRET', 'DATABASE_URL', 'REDIS_URL'];

  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      throw new Error(`Environment variable ${varName} is missing`);
    }
  }

  // Validate JWT_SECRET strength
  const jwtSecret = process.env.JWT_SECRET;
  if (jwtSecret) {
    if (jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long');
    }
    if (jwtSecret === 'your-secret-key-change-this-in-production') {
      throw new Error('Default JWT_SECRET detected. Change it immediately!');
    }
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs)
    ),
  ]);
}

export async function retryConnect<T>(
  fn: () => Promise<T>,
  serviceName: string,
  maxRetries = 5,
  delayMs = 2000
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      console.warn(
        `${serviceName} connection failed, retrying (${i + 1}/${maxRetries})...`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error(`Failed to connect to ${serviceName} after ${maxRetries} retries`);
}

export function sanitizeError(error: unknown): { name: string; message: string } {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message.replace(/api[_-]?key[=:]\s*\S+/gi, 'api_key=***'),
    };
  }
  return {
    name: 'Error',
    message: String(error).replace(/api[_-]?key[=:]\s*\S+/gi, 'api_key=***'),
  };
}
