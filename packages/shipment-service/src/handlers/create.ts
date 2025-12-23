import type { Context } from 'aws-lambda';
import { getLogger } from '@ecommerce/observability';
import { generateId, nowISO } from '@ecommerce/aws-utils';
import type { CreateShipmentInput, Shipment } from '../types';
import { saveShipment } from '../repository';
import { createShippingLabel } from '../carrier';

const logger = getLogger('shipment-service');

export async function handler(event: CreateShipmentInput, context: Context) {
  const correlationId = event.correlationId || generateId('corr');
  logger.setContext({ correlationId, orderId: event.orderId });
  logger.info('Creating shipment');

  const carrier = event.carrier || 'FEDEX';
  
  try {
    const { trackingNumber, labelUrl } = await createShippingLabel(carrier, event.shippingAddress);

    const shipment: Shipment = {
      shipmentId: generateId('ship'),
      orderId: event.orderId,
      carrier,
      trackingNumber,
      labelUrl,
      status: 'LABEL_CREATED',
      shippingAddress: event.shippingAddress,
      createdAt: nowISO(),
    };

    await saveShipment(shipment);
    logger.info('Shipment created', { shipmentId: shipment.shipmentId, trackingNumber });

    return { shipmentId: shipment.shipmentId, trackingNumber, labelUrl, carrier };
  } catch (error) {
    logger.error('Shipment creation failed', error);
    throw error;
  }
}
