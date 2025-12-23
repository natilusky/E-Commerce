import { PutCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient } from '@ecommerce/aws-utils';
import type { Payment, PaymentStatus } from './types';

const TABLE = process.env['PAYMENTS_TABLE'] || 'Payments';

export async function savePayment(payment: Payment): Promise<void> {
  await getDynamoDBClient().send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `PAYMENT#${payment.paymentId}`,
      SK: 'METADATA',
      GSI1PK: `ORDER#${payment.orderId}`,
      GSI1SK: `PAYMENT#${payment.paymentId}`,
      ...payment,
    },
  }));
}

export async function getPayment(paymentId: string): Promise<Payment | null> {
  const result = await getDynamoDBClient().send(new GetCommand({
    TableName: TABLE,
    Key: { PK: `PAYMENT#${paymentId}`, SK: 'METADATA' },
  }));
  return (result.Item as Payment) || null;
}

export async function updatePaymentStatus(
  paymentId: string,
  status: PaymentStatus,
  extra?: Record<string, unknown>
): Promise<void> {
  const updates = { status, ...extra };
  const expr = Object.keys(updates).map((k, i) => `#k${i} = :v${i}`).join(', ');
  
  await getDynamoDBClient().send(new UpdateCommand({
    TableName: TABLE,
    Key: { PK: `PAYMENT#${paymentId}`, SK: 'METADATA' },
    UpdateExpression: `SET ${expr}`,
    ExpressionAttributeNames: Object.fromEntries(Object.keys(updates).map((k, i) => [`#k${i}`, k])),
    ExpressionAttributeValues: Object.fromEntries(Object.values(updates).map((v, i) => [`:v${i}`, v])),
  }));
}

