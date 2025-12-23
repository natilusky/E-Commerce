import type { Context } from 'aws-lambda';
import { getLogger } from '@ecommerce/observability';
import { generateId, nowISO } from '@ecommerce/aws-utils';
import type { ProcessPaymentInput, Payment } from '../types';
import { savePayment } from '../repository';
import { createPaymentIntent } from '../stripe';

const logger = getLogger('payment-service');

export async function handler(event: ProcessPaymentInput, context: Context) {
  const correlationId = event.correlationId || generateId('corr');
  logger.setContext({ correlationId, orderId: event.orderId });
  logger.info('Processing payment', { amount: event.totalAmount });

  const paymentId = generateId('pay');

  try {
    const { id: stripePaymentIntentId, clientSecret } = await createPaymentIntent(
      event.totalAmount,
      event.currency,
      { orderId: event.orderId, customerId: event.customerId }
    );

    const payment: Payment = {
      paymentId,
      orderId: event.orderId,
      customerId: event.customerId,
      amount: event.totalAmount,
      currency: event.currency,
      status: 'PENDING',
      provider: 'STRIPE',
      providerPaymentId: stripePaymentIntentId,
      createdAt: nowISO(),
    };

    await savePayment(payment);
    logger.info('Payment created', { paymentId });

    return { paymentId, stripePaymentIntentId, clientSecret };
  } catch (error) {
    logger.error('Payment processing failed', error);
    throw error;
  }
}
