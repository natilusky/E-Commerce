import { getLogger } from '@ecommerce/observability';
import { updateInvoiceStatus } from '../repository';

const logger = getLogger('invoice-service');

export async function handler(event: { invoiceId: string; reason: string }) {
  logger.info('Voiding invoice', { invoiceId: event.invoiceId });
  
  await updateInvoiceStatus(event.invoiceId, 'VOID');
  
  logger.info('Invoice voided', { invoiceId: event.invoiceId });
  return { voided: true };
}

