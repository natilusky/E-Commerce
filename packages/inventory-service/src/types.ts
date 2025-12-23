export interface InventoryItem {
  productId: string;
  sku: string;
  availableQuantity: number;
  reservedQuantity: number;
}

export interface ReserveInput {
  orderId: string;
  items: Array<{ productId: string; quantity: number }>;
  correlationId?: string;
}

export interface ReleaseInput {
  orderId: string;
  items: Array<{ productId: string; quantity: number }>;
  correlationId?: string;
}

export interface AvailabilityCheck {
  productId: string;
  requestedQuantity: number;
  availableQuantity: number;
  isAvailable: boolean;
}
