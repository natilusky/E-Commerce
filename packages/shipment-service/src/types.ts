export type ShipmentStatus = 'LABEL_CREATED' | 'PICKED_UP' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';
export type Carrier = 'FEDEX' | 'UPS' | 'DHL' | 'USPS';

export interface Address {
  recipientName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
}

export interface Shipment {
  shipmentId: string;
  orderId: string;
  carrier: Carrier;
  trackingNumber: string;
  labelUrl: string;
  status: ShipmentStatus;
  shippingAddress: Address;
  createdAt: string;
}

export interface CreateShipmentInput {
  orderId: string;
  shippingAddress: Address;
  carrier?: Carrier;
  correlationId?: string;
}
