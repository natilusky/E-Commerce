import { getLogger } from '@ecommerce/observability';
import { getStripeClient } from '../stripe';

const logger = getLogger('payment-service');

export async function handler(event: { body: string; headers: Record<string, string> }) {
  const stripe = await getStripeClient();
  const sig = event.headers['stripe-signature'] || '';
  const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET'] || '';

  try {
    const stripeEvent = stripe.webhooks.constructEvent(event.body, sig, webhookSecret);
    logger.info('Stripe webhook received', { type: stripeEvent.type });

    switch (stripeEvent.type) {
      case 'payment_intent.succeeded':
        // Update payment status in DB
        logger.info('Payment succeeded', { id: stripeEvent.data.object.id });
        break;
      case 'payment_intent.payment_failed':
        logger.warn('Payment failed', { id: stripeEvent.data.object.id });
        break;
    }

    return { statusCode: 200, body: 'OK' };
  } catch (error) {
    logger.error('Webhook error', error);
    return { statusCode: 400, body: 'Webhook Error' };
  }
}

