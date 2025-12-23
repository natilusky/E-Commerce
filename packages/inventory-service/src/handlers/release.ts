import type { Context } from 'aws-lambda';
import { getLogger } from '@ecommerce/observability';
import { generateId } from '@ecommerce/aws-utils';
import type { ReleaseInput } from '../types';
import { releaseStock } from '../repository';

const logger = getLogger('inventory-service');

export async function handler(event: ReleaseInput, context: Context) {
  const correlationId = event.correlationId || generateId('corr');
  logger.setContext({ correlationId, orderId: event.orderId });
  logger.info('Releasing inventory', { itemCount: event.items.length });

  await releaseStock(event.items);

  logger.info('Inventory released');
  return { released: true, orderId: event.orderId };
}
