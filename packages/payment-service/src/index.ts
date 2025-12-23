import { PutCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient, generateId, getSecret } from '@ecommerce/aws-utils';
import Stripe from 'stripe';

const TABLE = process.env['PAYMENTS_TABLE'] || 'Payments';
let stripe: Stripe | null = null;

// Process payment (called by Step Functions saga)
export async function processPayment(event: { orderId: string; customerId: string; amount: number }) {
  const db = getDynamoDBClient();
  const paymentId = generateId('pay');

  // Init Stripe (cached)
  if (!stripe) stripe = new Stripe(await getSecret('stripe-api-key'), { apiVersion: '2023-10-16' });

  // Create Stripe PaymentIntent
  const intent = await stripe.paymentIntents.create({
    amount: event.amount,
    currency: 'usd',
    metadata: { orderId: event.orderId },
  });

  // Save to DynamoDB
  await db.send(new PutCommand({
    TableName: TABLE,
    Item: { PK: `PAY#${paymentId}`, SK: 'META', paymentId, orderId: event.orderId, status: 'PENDING', stripeId: intent.id },
  }));

  return { paymentId, clientSecret: intent.client_secret };
}

// Refund payment (compensation in saga)
export async function refundPayment(event: { paymentId: string }) {
  const db = getDynamoDBClient();
  const { Item } = await db.send(new GetCommand({ TableName: TABLE, Key: { PK: `PAY#${event.paymentId}`, SK: 'META' } }));
  if (!Item) throw new Error('Payment not found');

  if (!stripe) stripe = new Stripe(await getSecret('stripe-api-key'), { apiVersion: '2023-10-16' });
  await stripe.refunds.create({ payment_intent: Item.stripeId });

  await db.send(new UpdateCommand({
    TableName: TABLE, Key: { PK: `PAY#${event.paymentId}`, SK: 'META' },
    UpdateExpression: 'SET #s = :s', ExpressionAttributeNames: { '#s': 'status' }, ExpressionAttributeValues: { ':s': 'REFUNDED' },
  }));

  return { refunded: true };
}
