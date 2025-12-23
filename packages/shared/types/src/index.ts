// Core types for e-commerce
export interface Order {
  id: string;
  customerId: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED';
  items: Array<{ productId: string; quantity: number; price: number }>;
  total: number;
  createdAt: string;
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
}

export interface InventoryReservation {
  orderId: string;
  items: Array<{ productId: string; quantity: number }>;
}
