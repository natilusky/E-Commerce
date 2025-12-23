import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient } from '@ecommerce/aws-utils';
import type { Notification } from './types';

const TABLE = process.env['NOTIFICATIONS_TABLE'] || 'Notifications';

export async function saveNotification(notification: Notification): Promise<void> {
  await getDynamoDBClient().send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `NOTIFICATION#${notification.notificationId}`,
      SK: 'METADATA',
      GSI1PK: `CUSTOMER#${notification.customerId}`,
      GSI1SK: notification.sentAt,
      ...notification,
    },
  }));
}

