import { setTimeout as sleep } from "node:timers/promises";

export type RetryOptions = {
  retries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  jitter?: number;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  onRetry?: (error: unknown, attempt: number, delayMs: number) => void;
};

function defaultShouldRetry(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const anyError = error as Record<string, unknown>;
  const status = typeof anyError.status === "number" ? anyError.status : undefined;
  const code = typeof anyError.code === "string" ? anyError.code : undefined;
  return (
    status === 429 ||
    (status !== undefined && status >= 500) ||
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "ENOTFOUND" ||
    code === "EAI_AGAIN"
  );
}

export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const retries = options.retries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 300;
  const maxDelayMs = options.maxDelayMs ?? 5000;
  const jitter = options.jitter ?? 0.2;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const shouldRetry = options.shouldRetry?.(error, attempt) ?? defaultShouldRetry(error);
      if (!shouldRetry || attempt === retries) break;
      const delay = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
      const jitterAmount = delay * jitter * (Math.random() * 2 - 1);
      const waitMs = Math.max(0, Math.round(delay + jitterAmount));
      options.onRetry?.(error, attempt + 1, waitMs);
      await sleep(waitMs);
    }
  }

  throw lastError;
}
