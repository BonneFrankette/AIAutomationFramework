import validator from 'validator';

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function isValidEmail(email: string): boolean {
  return validator.isEmail(email);
}

export function sanitizeString(input: string): string {
  if (!input) return '';
  return validator.escape(validator.trim(input)).substring(0, 10000);
}

export function sanitizeHTML(input: string): string {
  if (!input) return '';
  return validator.stripLow(validator.escape(input));
}

export function parseGherkinSteps(text: string): string[] {
  const lines = text.split('\n');
  const steps: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (
      trimmed.startsWith('Given ') ||
      trimmed.startsWith('When ') ||
      trimmed.startsWith('Then ') ||
      trimmed.startsWith('And ') ||
      trimmed.startsWith('But ') ||
      trimmed.startsWith('Étant donné ') ||
      trimmed.startsWith('Quand ') ||
      trimmed.startsWith('Alors ') ||
      trimmed.startsWith('Et ')
    ) {
      steps.push(trimmed);
    }
  }

  return steps;
}

export function calculateDuration(startTime: Date, endTime: Date): number {
  return endTime.getTime() - startTime.getTime();
}

export async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

export function getStackTrace(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.stack;
  }
  return undefined;
}
