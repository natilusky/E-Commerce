// Error classes
export class ValidationError extends Error {
  constructor(message: string, public readonly details?: Record<string, unknown>) {
    super(message);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class NotFoundError extends Error {
  constructor(resource: string, identifier?: string) {
    super(identifier ? `${resource} with id ${identifier} not found` : `${resource} not found`);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}

export class OrderNotCancellableError extends Error {
  constructor(orderId: string, currentStatus: string) {
    super(`Order ${orderId} cannot be cancelled. Current status: ${currentStatus}`);
    this.name = 'OrderNotCancellableError';
    Object.setPrototypeOf(this, OrderNotCancellableError.prototype);
  }
}

export class InsufficientInventoryError extends Error {
  constructor(productId: string, requested: number, available: number) {
    super(`Insufficient inventory for product ${productId}. Requested: ${requested}, Available: ${available}`);
    this.name = 'InsufficientInventoryError';
    Object.setPrototypeOf(this, InsufficientInventoryError.prototype);
  }
}

export class IdempotencyConflictError extends Error {
  constructor(message = 'Idempotency key conflict') {
    super(message);
    this.name = 'IdempotencyConflictError';
    Object.setPrototypeOf(this, IdempotencyConflictError.prototype);
  }
}

// Simple error response helper
export const errorResponse = (statusCode: number, message: string) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ error: message }),
});

export const successResponse = (data: unknown, statusCode = 200) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});
