import type { Context } from 'aws-lambda';
import { getLogger } from '@ecommerce/observability';
import { generateId } from '@ecommerce/aws-utils';
import { InsufficientInventoryError } from '@ecommerce/errors';
import type { ReserveInput, AvailabilityCheck } from '../types';
import { getStockBatch, reserveStock } from '../repository';

const logger = getLogger('inventory-service');

export async function handler(event: ReserveInput, context: Context) {
  const correlationId = event.correlationId || generateId('corr');
  logger.setContext({ correlationId, orderId: event.orderId });
  logger.info('Reserving inventory', { itemCount: event.items.length });

  // Batch check availability (single request)
  const productIds = event.items.map(i => i.productId);
  const stockMap = await getStockBatch(productIds);

  const checks: AvailabilityCheck[] = event.items.map(item => ({
    productId: item.productId,
    requestedQuantity: item.quantity,
    availableQuantity: stockMap.get(item.productId) || 0,
    isAvailable: (stockMap.get(item.productId) || 0) >= item.quantity,
  }));

  const unavailable = checks.filter(c => !c.isAvailable);
  if (unavailable.length > 0) {
    logger.warn('Insufficient inventory', { unavailable });
    throw new InsufficientInventoryError(
      unavailable.map(u => ({
        productId: u.productId,
        requested: u.requestedQuantity,
        available: u.availableQuantity,
      }))
    );
  }

  // Atomic reserve (single transaction)
  await reserveStock(event.items);

  const reservationId = generateId('res');
  logger.info('Inventory reserved', { reservationId });

  return {
    reservationId,
    orderId: event.orderId,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  };
}
