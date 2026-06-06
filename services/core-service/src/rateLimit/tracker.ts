const limitMap = new Map<string, number[]>();
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_COMMENTS_PER_MINUTE = 20;

export const checkRateLimit = (userId: string): boolean => {
  const now = Date.now();
  let timestamps = limitMap.get(userId) || [];

  // Sliding Window: Remove timestamps older than WINDOW_MS (1 minute)
  timestamps = timestamps.filter(t => now - t < WINDOW_MS);

  // Add current request timestamp
  timestamps.push(now);
  limitMap.set(userId, timestamps);

  if (timestamps.length > MAX_COMMENTS_PER_MINUTE) {
    return true; // rate limited
  }

  return false; // not limited
};
