import type { Context } from 'aws-lambda';
import { getLogger } from '@ecommerce/observability';
import { generateId, nowISO } from '@ecommerce/aws-utils';
import type { GenerateInvoiceInput, Invoice } from '../types';
import { saveInvoice } from '../repository';
import { generateInvoiceContent, uploadInvoice } from '../storage';

const logger = getLogger('invoice-service');

export async function handler(event: GenerateInvoiceInput, context: Context) {
  const correlationId = event.correlationId || generateId('corr');
  logger.setContext({ correlationId, orderId: event.orderId });
  logger.info('Generating invoice');

  const invoiceId = generateId('inv');
  const invoiceNumber = `INV-${event.orderNumber.replace('ORD-', '')}`;
  const s3Key = `invoices/${event.customerId}/${invoiceId}.txt`;
  const now = nowISO();

  try {
    const content = generateInvoiceContent(event, invoiceNumber);
    await uploadInvoice(s3Key, content);

    const invoice: Invoice = {
      invoiceId,
      invoiceNumber,
      orderId: event.orderId,
      customerId: event.customerId,
      status: 'ISSUED',
      total: event.total,
      currency: event.currency,
      s3Key,
      createdAt: now,
    };

    await saveInvoice(invoice);
    logger.info('Invoice generated', { invoiceId, invoiceNumber });

    return { invoiceId, invoiceNumber, s3Key };
  } catch (error) {
    logger.error('Invoice generation failed', error);
    throw error;
  }
}
