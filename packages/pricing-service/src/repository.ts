import { BatchGetCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient, chunkArray, DYNAMO_LIMITS } from '@ecommerce/aws-utils';

const TABLE = process.env['PRODUCTS_TABLE'] || 'Products';

export interface Product {
  productId: string;
  name: string;
  price: number;
}

// Batch get products (up to 100 items per request)
export async function getProductsBatch(productIds: string[]): Promise<Map<string, Product>> {
  const client = getDynamoDBClient();
  const productMap = new Map<string, Product>();

  const chunks = chunkArray(productIds, DYNAMO_LIMITS.BATCH_GET);

  for (const chunk of chunks) {
    const result = await client.send(new BatchGetCommand({
      RequestItems: {
        [TABLE]: {
          Keys: chunk.map(id => ({ PK: `PRODUCT#${id}`, SK: 'METADATA' })),
        },
      },
    }));

    const items = result.Responses?.[TABLE] || [];
    for (const item of items) {
      const productId = (item['PK'] as string).replace('PRODUCT#', '');
      productMap.set(productId, {
        productId,
        name: item['name'] as string,
        price: item['price'] as number,
      });
    }
  }

  return productMap;
}
