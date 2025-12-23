import { PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getDynamoDBClient } from '@ecommerce/aws-utils';
import type { Invoice, InvoiceStatus } from './types';

const TABLE = process.env['INVOICES_TABLE'] || 'Invoices';

export async function saveInvoice(invoice: Invoice): Promise<void> {
  await getDynamoDBClient().send(new PutCommand({
    TableName: TABLE,
    Item: {
      PK: `INVOICE#${invoice.invoiceId}`,
      SK: 'METADATA',
      GSI1PK: `ORDER#${invoice.orderId}`,
      GSI1SK: `INVOICE#${invoice.invoiceId}`,
      GSI2PK: `CUSTOMER#${invoice.customerId}`,
      GSI2SK: invoice.createdAt,
      ...invoice,
    },
  }));
}

export async function updateInvoiceStatus(invoiceId: string, status: InvoiceStatus): Promise<void> {
  await getDynamoDBClient().send(new UpdateCommand({
    TableName: TABLE,
    Key: { PK: `INVOICE#${invoiceId}`, SK: 'METADATA' },
    UpdateExpression: 'SET #status = :status',
    ExpressionAttributeNames: { '#status': 'status' },
    ExpressionAttributeValues: { ':status': status },
  }));
}

