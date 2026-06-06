const store = new Map<string, number>();
const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Kiểm tra tính Idempotent bằng bộ nhớ đệm (In-memory Store).
 * @param idempKey Khóa tạo từ commentId hoặc senderId_eventTime
 * @returns true nếu là duplicate, false nếu là message mới
 */
export const checkIdempotency = (idempKey: string): boolean => {
  const now = Date.now();
  
  // Cleanup expired keys (TTL 24h)
  for (const [key, timestamp] of store.entries()) {
    if (now - timestamp > TTL_MS) {
      store.delete(key);
    }
  }

  // Nếu khóa đã tồn tại -> trùng lặp
  if (store.has(idempKey)) {
    return true;
  }
  
  // Lưu khóa mới
  store.set(idempKey, now);
  return false;
};
