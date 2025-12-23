import type { AvailabilityCheck } from '../types';
import { getStockBatch } from '../repository';

export async function handler(event: { items: Array<{ productId: string; quantity: number }> }) {
  // Single batch request for all products
  const productIds = event.items.map(i => i.productId);
  const stockMap = await getStockBatch(productIds);

  const checks: AvailabilityCheck[] = event.items.map(item => ({
    productId: item.productId,
    requestedQuantity: item.quantity,
    availableQuantity: stockMap.get(item.productId) || 0,
    isAvailable: (stockMap.get(item.productId) || 0) >= item.quantity,
  }));

  return {
    available: checks.every(c => c.isAvailable),
    items: checks,
  };
}
