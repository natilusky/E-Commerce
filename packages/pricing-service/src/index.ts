import { BatchGetCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient } from '@ecommerce/aws-utils';
import { successResponse, errorResponse } from '@ecommerce/errors';

const TABLE = process.env['PRODUCTS_TABLE'] || 'Products';
const TAX_RATE = 0.08;
const SHIPPING = 500;

export async function calculatePrice(event: { body: string }) {
  try {
    const { items, discountCode } = JSON.parse(event.body) as { items: Array<{ productId: string; quantity: number }>; discountCode?: string };

    // Get product prices
    const { Responses } = await getDynamoDBClient().send(new BatchGetCommand({
      RequestItems: { [TABLE]: { Keys: items.map(i => ({ PK: `PROD#${i.productId}`, SK: 'META' })) } },
    }));
    const prices = new Map((Responses?.[TABLE] || []).map(p => [p.PK.replace('PROD#', ''), p.price || 1000]));

    const lineItems = items.map(i => {
      const price = prices.get(i.productId) || 1000;
      return { productId: i.productId, quantity: i.quantity, unitPrice: price, total: price * i.quantity };
    });

    const subtotal = lineItems.reduce((s, i) => s + i.total, 0);
    const discount = discountCode === 'SAVE10' ? subtotal * 0.1 : discountCode === 'SAVE20' ? subtotal * 0.2 : 0;
    const tax = Math.round((subtotal - discount) * TAX_RATE);
    const total = subtotal - discount + tax + SHIPPING;

    return successResponse({ items: lineItems, subtotal, discount, tax, shipping: SHIPPING, total });
  } catch {
    return errorResponse(400, 'Invalid request');
  }
}
