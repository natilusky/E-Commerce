import type { Context } from 'aws-lambda';
import { getLogger } from '@ecommerce/observability';
import type { RefundInput } from '../types';
import { getPayment, updatePaymentStatus } from '../repository';
import { createRefund } from '../stripe';

const logger = getLogger('payment-service');

export async function handler(event: RefundInput, context: Context) {
  logger.info('Processing refund', { paymentId: event.paymentId });

  const payment = await getPayment(event.paymentId);
  if (!payment) throw new Error('Payment not found');

  const refundId = await createRefund(payment.providerPaymentId, event.amount);
  await updatePaymentStatus(event.paymentId, 'REFUNDED', { refundId });

  logger.info('Refund processed', { paymentId: event.paymentId, refundId });
  return { refundId };
}

