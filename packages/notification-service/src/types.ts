export type NotificationType =
  | 'ORDER_CONFIRMATION'
  | 'PAYMENT_RECEIVED'
  | 'PAYMENT_FAILED'
  | 'SHIPMENT_CREATED'
  | 'SHIPMENT_DELIVERED'
  | 'ORDER_CANCELLED'
  | 'REFUND_PROCESSED';

export type NotificationChannel = 'EMAIL' | 'SMS';

export interface Notification {
  notificationId: string;
  orderId: string;
  customerId: string;
  type: NotificationType;
  channel: NotificationChannel;
  status: 'SENT' | 'FAILED';
  sentAt: string;
}

export interface SendNotificationInput {
  orderId: string;
  customerId: string;
  email: string;
  type: NotificationType;
  data: Record<string, unknown>;
  correlationId?: string;
}
