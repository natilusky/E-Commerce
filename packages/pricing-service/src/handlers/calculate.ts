import type { APIGatewayProxyResult } from 'aws-lambda';
import { getLogger } from '@ecommerce/observability';
import type { PriceQuoteRequest, PriceQuote, PriceQuoteItem } from '../types';
import { getProductsBatch } from '../repository';

const logger = getLogger('pricing-service');

const TAX_RATE = 0.08;
const SHIPPING_FLAT = 500;
const FREE_SHIPPING_THRESHOLD = 5000;

const DISCOUNT_CODES: Record<string, number> = {
  SAVE10: 0.1,
  SAVE20: 0.2,
};

export async function handler(event: { body: string }): Promise<APIGatewayProxyResult> {
  try {
    const request: PriceQuoteRequest = JSON.parse(event.body);

    // Single batch request for all products
    const productIds = request.items.map(i => i.productId);
    const productMap = await getProductsBatch(productIds);

    const items: PriceQuoteItem[] = request.items.map((item, i) => {
      const product = productMap.get(item.productId);
      const unitPrice = product?.price || 1000; // Default $10
      const name = product?.name || `Product ${i + 1}`;
      const totalPrice = unitPrice * item.quantity;
      const tax = Math.round(totalPrice * TAX_RATE);

      return {
        productId: item.productId,
        name,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
        discount: 0,
        tax,
      };
    });

    const subtotal = items.reduce((s, i) => s + i.totalPrice, 0);
    const taxAmount = items.reduce((s, i) => s + i.tax, 0);

    let discountAmount = 0;
    if (request.discountCode && DISCOUNT_CODES[request.discountCode]) {
      discountAmount = Math.round(subtotal * DISCOUNT_CODES[request.discountCode]);
    }

    const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;

    const quote: PriceQuote = {
      items,
      subtotal,
      discountAmount,
      taxAmount,
      shippingCost,
      total: subtotal - discountAmount + taxAmount + shippingCost,
      currency: 'USD',
    };

    logger.info('Price calculated', { itemCount: items.length, total: quote.total });
    return { statusCode: 200, body: JSON.stringify(quote) };
  } catch (error) {
    logger.error('Price calculation failed', error);
    return { statusCode: 500, body: JSON.stringify({ error: 'Calculation failed' }) };
  }
}
