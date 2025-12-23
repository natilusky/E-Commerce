import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { randomUUID } from 'crypto';

// Clients (singleton)
let ddb: DynamoDBDocumentClient | null = null;
let eb: EventBridgeClient | null = null;

export const getDynamoDBClient = () => 
  ddb || (ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } }));

export const getEventBridgeClient = () => 
  eb || (eb = new EventBridgeClient({}));

// ID generation (UUID - no collisions)
export const generateId = (prefix: string) => `${prefix}_${randomUUID().replace(/-/g, '')}`;

// Publish event (fire & forget)
export async function publishEvent(type: string, detail: Record<string, unknown>) {
  try {
    await getEventBridgeClient().send(new PutEventsCommand({
      Entries: [{ EventBusName: process.env['EVENT_BUS_NAME'] || 'ecommerce-events', Source: 'ecommerce', DetailType: type, Detail: JSON.stringify(detail) }],
    }));
  } catch (e) { console.error('Event publish failed', e); }
}

// Secrets (cached)
const cache = new Map<string, string>();
export async function getSecret(id: string): Promise<string> {
  if (cache.has(id)) return cache.get(id)!;
  const client = new SecretsManagerClient({});
  const { SecretString } = await client.send(new GetSecretValueCommand({ SecretId: id }));
  cache.set(id, SecretString || '');
  return SecretString || '';
}

// Simple retry
export async function withRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); }
    catch (e) { if (i === retries - 1) throw e; await new Promise(r => setTimeout(r, 100 * (i + 1))); }
  }
  throw new Error('Retry failed');
}
