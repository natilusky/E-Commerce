import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { GenerateInvoiceInput } from './types';

const BUCKET = process.env['INVOICES_BUCKET'] || 'ecommerce-invoices';
let s3: S3Client | null = null;

const getS3 = () => s3 || (s3 = new S3Client({ region: process.env['AWS_REGION'] }));

export function generateInvoiceContent(input: GenerateInvoiceInput, invoiceNumber: string): string {
  const date = new Date().toISOString().split('T')[0];
  const addr = input.billingAddress;

  return `
INVOICE #${invoiceNumber}
Date: ${date}

Bill To:
${addr.recipientName}
${addr.addressLine1}${addr.addressLine2 ? '\n' + addr.addressLine2 : ''}
${addr.city}, ${addr.state} ${addr.postalCode}
${addr.country}

Items:
${input.items.map(i => `  ${i.name} x${i.quantity} @ $${(i.unitPrice / 100).toFixed(2)} = $${(i.total / 100).toFixed(2)}`).join('\n')}

Subtotal: $${(input.subtotal / 100).toFixed(2)}
Tax: $${(input.tax / 100).toFixed(2)}
Shipping: $${(input.shipping / 100).toFixed(2)}
-----------------------
Total: $${(input.total / 100).toFixed(2)} ${input.currency}
`.trim();
}

export async function uploadInvoice(key: string, content: string): Promise<void> {
  await getS3().send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: content,
    ContentType: 'text/plain',
  }));
}

export async function getInvoiceUrl(key: string): Promise<string> {
  return getSignedUrl(getS3(), new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: 3600 });
}

