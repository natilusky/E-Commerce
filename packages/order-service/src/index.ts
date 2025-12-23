import type { APIGatewayProxyEvent } from 'aws-lambda';
import { PutCommand, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient, generateId, publishEvent } from '@ecommerce/aws-utils';
import { successResponse, errorResponse } from '@ecommerce/errors';
import { z } from 'zod';

const TABLE = process.env['ORDERS_TABLE'] || 'Orders';
const IDEM_TABLE = process.env['IDEMPOTENCY_TABLE'] || 'Idempotency';

// Validation schema
const CreateOrderSchema = z.object({
  customerId: z.string(),
  items: z.array(z.object({ productId: z.string(), quantity: z.number().positive() })).min(1),
});

// Main handler - routes by HTTP method
export async function handler(event: APIGatewayProxyEvent) {
  const db = getDynamoDBClient();
  const method = event.httpMethod;
  const orderId = event.pathParameters?.orderId;

  // GET /orders/{orderId}
  if (method === 'GET' && orderId) {
    const { Item } = await db.send(new GetCommand({ TableName: TABLE, Key: { PK: `ORDER#${orderId}`, SK: 'META' } }));
    return Item ? successResponse(Item) : errorResponse(404, 'Order not found');
  }

  // GET /orders?customerId=xxx
  if (method === 'GET') {
    const customerId = event.queryStringParameters?.customerId;
    if (!customerId) return errorResponse(400, 'customerId required');
    const { Items } = await db.send(new QueryCommand({
      TableName: TABLE, IndexName: 'GSI1', KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: { ':pk': `CUST#${customerId}` }, Limit: 20,
    }));
    return successResponse({ orders: Items || [] });
  }

  // POST /orders (with idempotency)
  if (method === 'POST') {
    const idemKey = event.headers['x-idempotency-key'];
    if (!idemKey) return errorResponse(400, 'x-idempotency-key header required');

    // Check idempotency
    const existing = await db.send(new GetCommand({ TableName: IDEM_TABLE, Key: { PK: idemKey, SK: 'LOCK' } }));
    if (existing.Item?.status === 'COMPLETED') return successResponse(existing.Item.result);
    if (existing.Item?.status === 'IN_PROGRESS') return errorResponse(409, 'Request in progress');

    // Acquire lock
    try {
      await db.send(new PutCommand({
        TableName: IDEM_TABLE,
        Item: { PK: idemKey, SK: 'LOCK', status: 'IN_PROGRESS', expiresAt: Math.floor(Date.now() / 1000) + 300 },
        ConditionExpression: 'attribute_not_exists(PK)',
      }));
    } catch { return errorResponse(409, 'Request in progress'); }

    try {
      const input = CreateOrderSchema.parse(JSON.parse(event.body || '{}'));
      const id = generateId('ord');
      const items = input.items.map(i => ({ ...i, price: 1000 })); // Mock price
      const order = {
        id, customerId: input.customerId, status: 'PENDING' as const,
        items, total: items.reduce((s, i) => s + i.price * i.quantity, 0),
        createdAt: new Date().toISOString(),
      };

      await db.send(new PutCommand({
        TableName: TABLE,
        Item: { PK: `ORDER#${id}`, SK: 'META', GSI1PK: `CUST#${input.customerId}`, GSI1SK: order.createdAt, ...order },
      }));

      await publishEvent('order.created', { orderId: id, total: order.total });

      // Mark idempotency complete
      await db.send(new PutCommand({
        TableName: IDEM_TABLE,
        Item: { PK: idemKey, SK: 'LOCK', status: 'COMPLETED', result: order, expiresAt: Math.floor(Date.now() / 1000) + 86400 },
      }));

      return successResponse(order, 201);
    } catch (e) {
      if (e instanceof z.ZodError) return errorResponse(400, 'Invalid request');
      throw e;
    }
  }

  return errorResponse(405, 'Method not allowed');
}
