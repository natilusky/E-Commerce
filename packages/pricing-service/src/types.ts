export interface PriceQuoteItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  discount: number;
  tax: number;
}

export interface PriceQuote {
  items: PriceQuoteItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingCost: number;
  total: number;
  currency: string;
}

export interface PriceQuoteRequest {
  items: Array<{ productId: string; quantity: number }>;
  discountCode?: string;
}

