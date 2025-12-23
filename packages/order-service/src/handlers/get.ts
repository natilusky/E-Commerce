import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse, NotFoundError } from '@ecommerce/errors';
import { getOrder, listCustomerOrders } from '../repository';

export async function getOrderHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const orderId = event.pathParameters?.['orderId'];
  
  if (!orderId) {
    return errorResponse('orderId is required', 'BAD_REQUEST', 400);
  }

  const order = await getOrder(orderId);
  
  if (!order) {
    return errorResponse('Order not found', 'NOT_FOUND', 404);
  }

  return successResponse(order);
}

export async function listOrdersHandler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const customerId = event.queryStringParameters?.['customerId'];
  
  if (!customerId) {
    return errorResponse('customerId query parameter is required', 'BAD_REQUEST', 400);
  }

  const orders = await listCustomerOrders(customerId);
  
  return successResponse({ orders, count: orders.length });
}
