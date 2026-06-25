import pLimit from "p-limit";

export function createConcurrencyLimiter(limitCount: number) {
  return pLimit(Math.max(1, limitCount));
}
