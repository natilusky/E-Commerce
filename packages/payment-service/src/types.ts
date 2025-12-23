export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type PaymentProvider = 'STRIPE' | 'PAYPAL';

export interface Payment {
  paymentId: string;
  orderId: string;
  customerId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  provider: PaymentProvider;
  providerPaymentId: string;
  createdAt: string;
}

export interface ProcessPaymentInput {
  orderId: string;
  customerId: string;
  totalAmount: number;
  currency: string;
  correlationId?: string;
}

export interface RefundInput {
  paymentId: string;
  amount?: number;
  correlationId?: string;
}
