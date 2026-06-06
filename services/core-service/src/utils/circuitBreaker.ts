export enum CircuitBreakerState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF-OPEN'
}

export class CircuitBreaker {
  private state: CircuitBreakerState = CircuitBreakerState.CLOSED;
  private failureCount: number = 0;
  private failureThreshold: number;
  private recoveryTimeMs: number;
  private nextAttemptTime: number = 0;

  constructor(failureThreshold = 5, recoveryTimeMs = 30000) {
    this.failureThreshold = failureThreshold;
    this.recoveryTimeMs = recoveryTimeMs;
  }

  public async fire<T>(action: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
    if (this.state === CircuitBreakerState.OPEN) {
      if (Date.now() >= this.nextAttemptTime) {
        this.state = CircuitBreakerState.HALF_OPEN;
        console.log('[Circuit Breaker] Trạng thái chuyển sang HALF-OPEN. Đang thử lại 1 request...');
      } else {
        console.warn('[Circuit Breaker] Trạng thái đang OPEN. Từ chối request và trả về kết quả dự phòng (fallback).');
        return fallback();
      }
    }

    try {
      const result = await action();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      console.error(`[Circuit Breaker] Gọi hành động thất bại:`, (error as Error).message);
      return fallback();
    }
  }

  private onSuccess() {
    if (this.state === CircuitBreakerState.HALF_OPEN) {
      console.log('[Circuit Breaker] Request thử nghiệm thành công. Mạch quay về CLOSED.');
    }
    this.state = CircuitBreakerState.CLOSED;
    this.failureCount = 0;
  }

  private onFailure() {
    this.failureCount++;
    console.warn(`[Circuit Breaker] Số lỗi liên tiếp: ${this.failureCount}/${this.failureThreshold}`);

    if (this.failureCount >= this.failureThreshold || this.state === CircuitBreakerState.HALF_OPEN) {
      this.state = CircuitBreakerState.OPEN;
      this.nextAttemptTime = Date.now() + this.recoveryTimeMs;
      console.error(`[Circuit Breaker] Mạch chuyển sang OPEN. Các request tiếp theo sẽ bị từ chối trong ${this.recoveryTimeMs / 1000} giây.`);
    }
  }
}

// Khởi tạo Circuit Breaker cho AI (Groq/OpenAI) theo đúng thông số trong báo cáo: Threshold = 5, Recovery Time = 30s
export const aiCircuitBreaker = new CircuitBreaker(5, 30000);
