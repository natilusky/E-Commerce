export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'PAID' | 'VOID';

export interface Address {
  recipientName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface InvoiceItem {
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  invoiceId: string;
  invoiceNumber: string;
  orderId: string;
  customerId: string;
  status: InvoiceStatus;
  total: number;
  currency: string;
  s3Key: string;
  createdAt: string;
}

export interface GenerateInvoiceInput {
  orderId: string;
  customerId: string;
  orderNumber: string;
  billingAddress: Address;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  currency: string;
  correlationId?: string;
}
