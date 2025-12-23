import { getCircuitBreaker } from '@ecommerce/aws-utils';
import type { Address, Carrier } from './types';

interface CarrierResponse {
  trackingNumber: string;
  labelUrl: string;
}

// Mock carrier API (replace with real API in production)
async function callCarrierApi(carrier: Carrier, address: Address): Promise<CarrierResponse> {
  await new Promise(r => setTimeout(r, 100)); // Simulate latency
  return {
    trackingNumber: `${carrier}${Date.now()}`,
    labelUrl: `https://labels.example.com/${carrier.toLowerCase()}/${Date.now()}.pdf`,
  };
}

export async function createShippingLabel(
  carrier: Carrier,
  address: Address
): Promise<CarrierResponse> {
  const circuitBreaker = getCircuitBreaker(`${carrier.toLowerCase()}-api`);
  
  return circuitBreaker.execute(
    () => callCarrierApi(carrier, address),
    async () => {
      // Fallback to DHL if primary carrier fails
      console.warn(`${carrier} unavailable, using DHL fallback`);
      return callCarrierApi('DHL', address);
    }
  );
}

