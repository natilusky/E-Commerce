import type { Context } from 'aws-lambda';
import { getLogger } from '@ecommerce/observability';
import { generateId, nowISO } from '@ecommerce/aws-utils';
import type { SendNotificationInput, Notification } from '../types';
import { saveNotification } from '../repository';
import { sendEmail } from '../email';

const logger = getLogger('notification-service');

export async function handler(event: SendNotificationInput, context: Context) {
  const correlationId = event.correlationId || generateId('corr');
  logger.setContext({ correlationId, orderId: event.orderId });
  logger.info('Sending notification', { type: event.type });

  const notificationId = generateId('notif');
  const now = nowISO();

  try {
    await sendEmail(event.email, event.type, event.data);

    const notification: Notification = {
      notificationId,
      orderId: event.orderId,
      customerId: event.customerId,
      type: event.type,
      channel: 'EMAIL',
      status: 'SENT',
      sentAt: now,
    };

    await saveNotification(notification);
    logger.info('Notification sent', { notificationId });

    return { notificationId, sent: true };
  } catch (error) {
    logger.error('Notification failed', error);

    // Still save failed notification for tracking
    await saveNotification({
      notificationId,
      orderId: event.orderId,
      customerId: event.customerId,
      type: event.type,
      channel: 'EMAIL',
      status: 'FAILED',
      sentAt: now,
    });

    // Don't throw - notifications are non-critical
    return { notificationId, sent: false, error: (error as Error).message };
  }
}
