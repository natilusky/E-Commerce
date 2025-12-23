import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import { publishEvent, DYNAMO_LIMITS, generateId, nowISO } from '@ecommerce/aws-utils';
import { getLogger } from '@ecommerce/observability';
import { handleError, BadRequestError, ConflictError } from '@ecommerce/errors';
import { CreateOrderSchema, type Order, type OrderItem } from '../types';
import { saveOrder } from '../repository';
import { checkIdempotency, acquireLock, completeLock, releaseLock } from '../idempotency';
import { z } from 'zod';

const logger = getLogger('order-service');
const SAGA_ARN = process.env['ORDER_SAGA_ARN'] || '';
let sfn: SFNClient | null = null;

const response = (statusCode: number, body: unknown): APIGatewayProxyResult => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

const generateOrderNumber = () => `ORD-${Date.now().toString(36).toUpperCase()}`;

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const correlationId = event.headers['x-correlation-id'] || generateId('corr');
  logger.setContext({ correlationId });
  
  const idempotencyKey = event.headers['X-Idempotency-Key'] || event.headers['x-idempotency-key'];
  if (!idempotencyKey) {
    return response(400, { error: 'X-Idempotency-Key header required' });
  }

  try {
    // Check idempotency state
    const idempotencyState = await checkIdempotency(idempotencyKey);
    
    if (idempotencyState.status === 'COMPLETED') {
      logger.info('Returning cached result', { idempotencyKey });
      return response(200, idempotencyState.result);
    }
    
    if (idempotencyState.status === 'IN_PROGRESS') {
      return response(409, { error: 'Request already in progress', code: 'IDEMPOTENCY_CONFLICT' });
    }

    // Try to acquire lock
    const lockAcquired = await acquireLock(idempotencyKey);
    if (!lockAcquired) {
      return response(409, { error: 'Request already in progress', code: 'IDEMPOTENCY_CONFLICT' });
    }

    try {
      // Validate input
      const input = CreateOrderSchema.parse(JSON.parse(event.body || '{}'));

      // Validate item count for atomic operations
      if (input.items.length > DYNAMO_LIMITS.TRANSACT_WRITE) {
        throw new BadRequestError(
          `Order cannot exceed ${DYNAMO_LIMITS.TRANSACT_WRITE} unique items`
        );
      }

      // Build order
      const orderId = generateId('ord');
      const now = nowISO();

      const items: OrderItem[] = input.items.map((item, i) => ({
        productId: item.productId,
        productName: `Product ${i + 1}`,
        sku: `SKU-${item.productId}`,
        quantity: item.quantity,
        unitPrice: 1000,
        totalPrice: item.quantity * 1000,
        discount: 0,
        tax: Math.round(item.quantity * 1000 * 0.08),
      }));

      const subtotal = items.reduce((s, i) => s + i.totalPrice, 0);
      const taxAmount = items.reduce((s, i) => s + i.tax, 0);
      const shippingCost = 500;

      const order: Order = {
        id: orderId,
        customerId: input.customerId,
        status: 'PENDING',
        items,
        shippingAddress: input.shippingAddress,
        subtotal,
        shippingCost,
        taxAmount,
        discountAmount: 0,
        totalAmount: subtotal + taxAmount + shippingCost,
        currency: 'USD',
        orderNumber: generateOrderNumber(),
        version: 1,
        createdAt: now,
        updatedAt: now,
      };

      await saveOrder(order);

      // Start saga (fire and forget - saga handles its own errors)
      if (SAGA_ARN) {
        sfn = sfn || new SFNClient({});
        try {
          await sfn.send(new StartExecutionCommand({
            stateMachineArn: SAGA_ARN,
            name: orderId, // Use orderId as execution name for idempotency
            input: JSON.stringify({
              orderId,
              customerId: input.customerId,
              totalAmount: order.totalAmount,
              currency: order.currency,
              items: input.items,
              shippingAddress: input.shippingAddress,
              correlationId,
            }),
          }));
        } catch (sfnError) {
          // Log but don't fail - order is created, saga can be retried
          logger.warn('Failed to start saga', sfnError);
        }
      }

      await publishEvent('order.created', {
        orderId,
        orderNumber: order.orderNumber,
        totalAmount: order.totalAmount,
        customerId: order.customerId,
      }, { correlationId });
      
      await completeLock(idempotencyKey, order);

      logger.info('Order created', { orderId, orderNumber: order.orderNumber });
      return response(201, order);
      
    } catch (error) {
      // Release lock on error so request can be retried
      await releaseLock(idempotencyKey);
      throw error;
    }
    
  } catch (error) {
    logger.error('Create order failed', error);
    
    if (error instanceof z.ZodError) {
      return response(400, { error: 'Validation failed', details: error.errors });
    }
    
    return handleError(error);
  }
}
