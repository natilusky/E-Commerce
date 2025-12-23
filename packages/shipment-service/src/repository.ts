import { PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient } from '@ecommerce/aws-utils';
import type { Shipment, ShipmentStatus } from './types';

const TABLE = process.env['SHIPMENTS_TABLE'] || 'Shipments';

export async function saveShipment(shipment: Shipment): Promise<void> {
  await getDynamoDBClient().send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `SHIPMENT#${shipment.shipmentId}`,
      SK: 'METADATA',
      GSI1PK: `ORDER#${shipment.orderId}`,
      GSI1SK: `SHIPMENT#${shipment.shipmentId}`,
      ...shipment,
    },
  }));
}

export async function updateShipmentStatus(
  shipmentId: string,
  status: ShipmentStatus,
  extra?: Record<string, unknown>
): Promise<void> {
  await getDynamoDBClient().send(new UpdateCommand({
    TableName: TABLE,
    Key: { PK: `SHIPMENT#${shipmentId}`, SK: 'METADATA' },
    UpdateExpression: 'SET #status = :status, updatedAt = :now',
    ExpressionAttributeNames: { '#status': 'status' },
    ExpressionAttributeValues: {
      ':status': status,
      ':now': new Date().toISOString(),
      ...extra,
    },
  }));
}

