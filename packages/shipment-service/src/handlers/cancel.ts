import { getLogger } from '@ecommerce/observability';
import { updateShipmentStatus } from '../repository';

const logger = getLogger('shipment-service');

export async function handler(event: { shipmentId: string; reason: string }) {
  logger.info('Cancelling shipment', { shipmentId: event.shipmentId });
  
  await updateShipmentStatus(event.shipmentId, 'CANCELLED', { cancelReason: event.reason });
  
  logger.info('Shipment cancelled', { shipmentId: event.shipmentId });
  return { cancelled: true };
}

