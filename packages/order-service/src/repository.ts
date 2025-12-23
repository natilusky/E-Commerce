import { PutCommand, GetCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { getDynamoDBClient, sanitizeKey } from '@ecommerce/aws-utils';
import type { Order } from './types';

const TABLE = process.env['ORDERS_TABLE'] || 'OrderService';

export async function saveOrder(order: Order): Promise<void> {
  const safeCustomerId = sanitizeKey(order.customerId);
  
  await getDynamoDBClient().send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `ORDER#${order.id}`,
      SK: 'METADATA',
      GSI1PK: `CUSTOMER#${safeCustomerId}`,
      GSI1SK: order.createdAt,
      GSI2PK: `STATUS#${order.status}`,
      GSI2SK: order.createdAt,
      ...order,
    },
    // Prevent overwriting existing order (idempotency safety)
    ConditionExpression: 'attribute_not_exists(PK)',
  }));
}

export async function getOrder(orderId: string): Promise<Order | null> {
  const result = await getDynamoDBClient().send(new GetCommand({
    TableName: TABLE,
    Key: { PK: `ORDER#${orderId}`, SK: 'METADATA' },
  }));
  
  if (!result.Item) return null;
  
  // Remove DynamoDB internal fields
  const { PK, SK, GSI1PK, GSI1SK, GSI2PK, GSI2SK, ...order } = result.Item;
  return order as Order;
}

export async function updateOrderStatus(
  orderId: string,
  status: Order['status'],
  allowedStatuses: Order['status'][]
): Promise<boolean> {
  try {
    await getDynamoDBClient().send(new UpdateCommand({
      TableName: TABLE,
      Key: { PK: `ORDER#${orderId}`, SK: 'METADATA' },
      UpdateExpression: 'SET #status = :status, updatedAt = :now, #version = #version + :one, GSI2PK = :gsi2pk',
      ConditionExpression: `#status IN (${allowedStatuses.map((_, i) => `:s${i}`).join(', ')})`,
      ExpressionAttributeNames: { '#status': 'status', '#version': 'version' },
      ExpressionAttributeValues: {
        ':status': status,
        ':now': new Date().toISOString(),
        ':one': 1,
        ':gsi2pk': `STATUS#${status}`,
        ...Object.fromEntries(allowedStatuses.map((s, i) => [`:s${i}`, s])),
      },
    }));
    return true;
  } catch (error) {
    if (error instanceof ConditionalCheckFailedException) {
      return false;
    }
    throw error;
  }
}

export async function listCustomerOrders(
  customerId: string,
  limit = 50
): Promise<Order[]> {
  const safeCustomerId = sanitizeKey(customerId);
  
  const result = await getDynamoDBClient().send(new QueryCommand({
    TableName: TABLE,
    IndexName: 'GSI1-CustomerOrders',
    KeyConditionExpression: 'GSI1PK = :pk',
    ExpressionAttributeValues: { ':pk': `CUSTOMER#${safeCustomerId}` },
    ScanIndexForward: false, // Newest first
    Limit: limit,
  }));
  
  return (result.Items || []).map(item => {
    const { PK, SK, GSI1PK, GSI1SK, GSI2PK, GSI2SK, ...order } = item;
    return order as Order;
  });
}
