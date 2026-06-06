export enum CircuitBreakerState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export class CircuitBreakerOpenError extends Error {
  constructor(message: string = 'Circuit Breaker is OPEN. Request blocked.') {
    super(message);
    this.name = 'CircuitBreakerOpenError';
  }
}

export class CircuitBreaker {
  private state: CircuitBreakerState = CircuitBreakerState.CLOSED;
  private failureCount: number = 0;
  private readonly failureThreshold: number = 5;
  private readonly resetTimeoutMs: number = 30000;
  private nextAttempt: number = 0;

  public async execute<T>(action: () => Promise<T>): Promise<T> {
    if (this.state === CircuitBreakerState.OPEN) {
      if (Date.now() >= this.nextAttempt) {
        this.transitionTo(CircuitBreakerState.HALF_OPEN);
      } else {
        throw new CircuitBreakerOpenError();
      }
    }

    try {
      const result = await action();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;
    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.transitionTo(CircuitBreakerState.CLOSED);
    }
  }

  private onFailure(): void {
    this.failureCount++;
    if (this.state === CircuitBreakerState.HALF_OPEN || this.failureCount >= this.failureThreshold) {
      this.transitionTo(CircuitBreakerState.OPEN);
      this.nextAttempt = Date.now() + this.resetTimeoutMs;
    }
  }

  private transitionTo(newState: CircuitBreakerState): void {
    console.log(`[CircuitBreaker] State transitioning from ${this.state} to ${newState}`);
    this.state = newState;
  }

  public getState(): CircuitBreakerState {
    return this.state;
  }
}

// Export singleton instance for Facebook API
export const facebookCircuitBreaker = new CircuitBreaker();
