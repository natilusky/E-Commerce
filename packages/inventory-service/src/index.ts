import { BatchGetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient, generateId } from '@ecommerce/aws-utils';

const TABLE = process.env['INVENTORY_TABLE'] || 'Inventory';

// Reserve inventory atomically (called by Step Functions saga)
export async function reserveInventory(event: { orderId: string; items: Array<{ productId: string; quantity: number }> }) {
  const db = getDynamoDBClient();

  // Check availability
  const { Responses } = await db.send(new BatchGetCommand({
    RequestItems: { [TABLE]: { Keys: event.items.map(i => ({ PK: `PROD#${i.productId}`, SK: 'INV' })) } },
  }));

  const stock = new Map((Responses?.[TABLE] || []).map(i => [i.PK.replace('PROD#', ''), i.available || 0]));
  const unavailable = event.items.filter(i => (stock.get(i.productId) || 0) < i.quantity);
  if (unavailable.length) throw new Error(`Insufficient stock: ${unavailable.map(i => i.productId).join(', ')}`);

  // Reserve atomically using DynamoDB transactions
  await db.send(new TransactWriteCommand({
    TransactItems: event.items.map(i => ({
      Update: {
        TableName: TABLE,
        Key: { PK: `PROD#${i.productId}`, SK: 'INV' },
        UpdateExpression: 'SET available = available - :q, reserved = reserved + :q',
        ConditionExpression: 'available >= :q',
        ExpressionAttributeValues: { ':q': i.quantity },
      },
    })),
  }));

  return { reservationId: generateId('res'), orderId: event.orderId };
}

// Release inventory (compensation in saga)
export async function releaseInventory(event: { orderId: string; items: Array<{ productId: string; quantity: number }> }) {
  const db = getDynamoDBClient();

  await db.send(new TransactWriteCommand({
    TransactItems: event.items.map(i => ({
      Update: {
        TableName: TABLE,
        Key: { PK: `PROD#${i.productId}`, SK: 'INV' },
        UpdateExpression: 'SET available = available + :q, reserved = reserved - :q',
        ExpressionAttributeValues: { ':q': i.quantity },
      },
    })),
  }));

  return { released: true };
}
