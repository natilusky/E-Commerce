import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import type { NotificationType } from './types';

const FROM_EMAIL = process.env['FROM_EMAIL'] || 'orders@example.com';
let ses: SESClient | null = null;

const getSES = () => ses || (ses = new SESClient({ region: process.env['AWS_REGION'] }));

type Template = { subject: string; body: (data: Record<string, unknown>) => string };

const TEMPLATES: Record<NotificationType, Template> = {
  ORDER_CONFIRMATION: {
    subject: 'Order Confirmed - #{{orderNumber}}',
    body: (d) => `Thank you for your order #${d['orderNumber']}!\n\nTotal: $${((d['totalAmount'] as number) / 100).toFixed(2)}\n\nWe'll notify you when it ships.`,
  },
  PAYMENT_RECEIVED: {
    subject: 'Payment Received',
    body: (d) => `Payment of $${((d['amount'] as number) / 100).toFixed(2)} received for order #${d['orderNumber']}.`,
  },
  PAYMENT_FAILED: {
    subject: 'Payment Failed',
    body: (d) => `Payment failed for order #${d['orderNumber']}. Please update your payment method.`,
  },
  SHIPMENT_CREATED: {
    subject: 'Your Order Has Shipped!',
    body: (d) => `Order #${d['orderNumber']} is on its way!\n\nTracking: ${d['trackingNumber']}\nCarrier: ${d['carrier']}`,
  },
  SHIPMENT_DELIVERED: {
    subject: 'Order Delivered',
    body: (d) => `Your order #${d['orderNumber']} has been delivered!`,
  },
  ORDER_CANCELLED: {
    subject: 'Order Cancelled',
    body: (d) => `Order #${d['orderNumber']} has been cancelled.\n\nReason: ${d['reason'] || 'Customer request'}`,
  },
  REFUND_PROCESSED: {
    subject: 'Refund Processed',
    body: (d) => `A refund of $${((d['amount'] as number) / 100).toFixed(2)} has been processed for order #${d['orderNumber']}.`,
  },
};

export async function sendEmail(
  to: string,
  type: NotificationType,
  data: Record<string, unknown>
): Promise<void> {
  const template = TEMPLATES[type];
  if (!template) throw new Error(`Unknown notification type: ${type}`);

  const subject = template.subject.replace('{{orderNumber}}', (data['orderNumber'] as string) || '');

  await getSES().send(new SendEmailCommand({
    Source: FROM_EMAIL,
    Destination: { ToAddresses: [to] },
    Message: {
      Subject: { Data: subject },
      Body: { Text: { Data: template.body(data) } },
    },
  }));
}

