import Stripe from 'stripe';
import { getSecret, SecretIds } from '@ecommerce/aws-utils';

let stripe: Stripe | null = null;

export async function getStripeClient(): Promise<Stripe> {
  if (!stripe) {
    const apiKey = await getSecret(SecretIds.STRIPE_API_KEY);
    stripe = new Stripe(apiKey, { apiVersion: '2023-10-16' });
  }
  return stripe;
}

export async function createPaymentIntent(
  amount: number,
  currency: string,
  metadata: Record<string, string>
): Promise<{ id: string; clientSecret: string }> {
  const client = await getStripeClient();
  const intent = await client.paymentIntents.create({
    amount,
    currency: currency.toLowerCase(),
    metadata,
    automatic_payment_methods: { enabled: true },
  });
  return { id: intent.id, clientSecret: intent.client_secret || '' };
}

export async function createRefund(
  paymentIntentId: string,
  amount?: number
): Promise<string> {
  const client = await getStripeClient();
  const refund = await client.refunds.create({
    payment_intent: paymentIntentId,
    amount,
  });
  return refund.id;
}

