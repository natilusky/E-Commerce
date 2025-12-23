import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { publishEvent, generateId } from '@ecommerce/aws-utils';
import { getLogger } from '@ecommerce/observability';
import { successResponse, errorResponse, handleError } from '@ecommerce/errors';
import { updateOrderStatus } from '../repository';

const logger = getLogger('order-service');

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const correlationId = event.headers['x-correlation-id'] || generateId('corr');
  logger.setContext({ correlationId });
  
  const orderId = event.pathParameters?.['orderId'];
  
  if (!orderId) {
    return errorResponse('orderId is required', 'BAD_REQUEST', 400);
  }

  try {
    const updated = await updateOrderStatus(orderId, 'CANCELLED', ['PENDING', 'CONFIRMED']);

    if (!updated) {
      return errorResponse(
        'Order cannot be cancelled in current state',
        'INVALID_STATE',
        400
      );
    }

    await publishEvent('order.cancelled', { orderId, reason: 'Customer requested' }, { correlationId });
    
    logger.info('Order cancelled', { orderId });
    return successResponse({ cancelled: true, orderId });
    
  } catch (error) {
    logger.error('Cancel order failed', error);
    return handleError(error);
  }
}
