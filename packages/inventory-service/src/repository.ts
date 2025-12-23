import { BatchGetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient, chunkArray, DYNAMO_LIMITS, withRetry } from '@ecommerce/aws-utils';

const TABLE = process.env['INVENTORY_TABLE'] || 'Inventory';

/**
 * Batch get stock levels with UnprocessedKeys handling
 */
export async function getStockBatch(
  productIds: string[]
): Promise<Map<string, number>> {
  const client = getDynamoDBClient();
  const stockMap = new Map<string, number>();

  const chunks = chunkArray(productIds, DYNAMO_LIMITS.BATCH_GET);

  for (const chunk of chunks) {
    let keysToProcess = chunk.map(id => ({ PK: `PRODUCT#${id}`, SK: 'INVENTORY' }));
    
    // Retry loop for UnprocessedKeys
    while (keysToProcess.length > 0) {
      const result = await client.send(new BatchGetCommand({
        RequestItems: {
          [TABLE]: { Keys: keysToProcess },
        },
      }));

      // Process returned items
      const items = result.Responses?.[TABLE] || [];
      for (const item of items) {
        const productId = (item['PK'] as string).replace('PRODUCT#', '');
        stockMap.set(productId, (item['availableQuantity'] as number) || 0);
      }

      // Check for unprocessed keys (throttling)
      const unprocessed = result.UnprocessedKeys?.[TABLE]?.Keys;
      if (unprocessed && unprocessed.length > 0) {
        // Exponential backoff before retry
        await new Promise(r => setTimeout(r, 100 + Math.random() * 100));
        keysToProcess = unprocessed as typeof keysToProcess;
      } else {
        keysToProcess = [];
      }
    }
  }

  // Set 0 for products not found
  for (const id of productIds) {
    if (!stockMap.has(id)) stockMap.set(id, 0);
  }

  return stockMap;
}

/**
 * Atomic reserve - ALL items reserved or NONE
 * @throws Error if items > 100 (DynamoDB transaction limit)
 * @throws TransactionCanceledException if any item has insufficient stock
 */
export async function reserveStock(
  items: Array<{ productId: string; quantity: number }>
): Promise<void> {
  if (items.length === 0) return;
  
  if (items.length > DYNAMO_LIMITS.TRANSACT_WRITE) {
    throw new Error(
      `Cannot atomically reserve ${items.length} items. ` +
      `Maximum ${DYNAMO_LIMITS.TRANSACT_WRITE} items per transaction.`
    );
  }

  await withRetry(
    async () => {
      await getDynamoDBClient().send(new TransactWriteCommand({
        TransactItems: items.map(item => ({
          Update: {
            TableName: TABLE,
            Key: { PK: `PRODUCT#${item.productId}`, SK: 'INVENTORY' },
            UpdateExpression: 'SET availableQuantity = availableQuantity - :qty, reservedQuantity = reservedQuantity + :qty',
            ConditionExpression: 'availableQuantity >= :qty',
            ExpressionAttributeValues: { ':qty': item.quantity },
          },
        })),
      }));
    },
    {
      maxRetries: 2,
      shouldRetry: (error) => {
        // Retry on transient errors, not on validation failures
        return error.name === 'TransactionConflictException';
      },
    }
  );
}

/**
 * Atomic release - ALL items released or NONE
 */
export async function releaseStock(
  items: Array<{ productId: string; quantity: number }>
): Promise<void> {
  if (items.length === 0) return;
  
  if (items.length > DYNAMO_LIMITS.TRANSACT_WRITE) {
    throw new Error(
      `Cannot atomically release ${items.length} items. ` +
      `Maximum ${DYNAMO_LIMITS.TRANSACT_WRITE} items per transaction.`
    );
  }

  await getDynamoDBClient().send(new TransactWriteCommand({
    TransactItems: items.map(item => ({
      Update: {
        TableName: TABLE,
        Key: { PK: `PRODUCT#${item.productId}`, SK: 'INVENTORY' },
        UpdateExpression: 'SET availableQuantity = availableQuantity + :qty, reservedQuantity = reservedQuantity - :qty',
        ExpressionAttributeValues: { ':qty': item.quantity },
      },
    })),
  }));
}
