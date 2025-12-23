import { PutCommand, GetCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { getDynamoDBClient, sanitizeKey } from '@ecommerce/aws-utils';

const TABLE = process.env['IDEMPOTENCY_TABLE'] || 'Idempotency';
const LOCK_TTL = 300; // 5 minutes
const RESULT_TTL = 86400; // 24 hours

export interface IdempotencyResult {
  status: 'NEW' | 'IN_PROGRESS' | 'COMPLETED';
  result?: unknown;
}

export async function checkIdempotency(key: string): Promise<IdempotencyResult> {
  const safeKey = sanitizeKey(key);
  const result = await getDynamoDBClient().send(new GetCommand({
    TableName: TABLE,
    Key: { PK: `IDEMPOTENCY#${safeKey}`, SK: 'LOCK' },
  }));

  if (!result.Item) {
    return { status: 'NEW' };
  }

  // Check if lock is expired
  const expiresAt = result.Item['expiresAt'] as number;
  if (result.Item['status'] === 'IN_PROGRESS' && expiresAt < Math.floor(Date.now() / 1000)) {
    // Lock expired - treat as new (will be overwritten)
    return { status: 'NEW' };
  }

  if (result.Item['status'] === 'COMPLETED') {
    return { status: 'COMPLETED', result: result.Item['result'] };
  }

  return { status: 'IN_PROGRESS' };
}

export async function acquireLock(key: string): Promise<boolean> {
  const safeKey = sanitizeKey(key);
  const now = Math.floor(Date.now() / 1000);
  
  try {
    await getDynamoDBClient().send(new PutCommand({
      TableName: TABLE,
      Item: {
        PK: `IDEMPOTENCY#${safeKey}`,
        SK: 'LOCK',
        status: 'IN_PROGRESS',
        expiresAt: now + LOCK_TTL,
        createdAt: new Date().toISOString(),
      },
      // Only succeed if: doesn't exist OR is expired
      ConditionExpression: 'attribute_not_exists(PK) OR expiresAt < :now',
      ExpressionAttributeValues: { ':now': now },
    }));
    return true;
  } catch (error) {
    if (error instanceof ConditionalCheckFailedException) {
      return false; // Lock already held
    }
    throw error;
  }
}

export async function completeLock(key: string, result: unknown): Promise<void> {
  const safeKey = sanitizeKey(key);
  await getDynamoDBClient().send(new UpdateCommand({
    TableName: TABLE,
    Key: { PK: `IDEMPOTENCY#${safeKey}`, SK: 'LOCK' },
    UpdateExpression: 'SET #status = :status, #result = :result, expiresAt = :exp',
    ExpressionAttributeNames: { '#status': 'status', '#result': 'result' },
    ExpressionAttributeValues: {
      ':status': 'COMPLETED',
      ':result': result,
      ':exp': Math.floor(Date.now() / 1000) + RESULT_TTL,
    },
  }));
}

export async function releaseLock(key: string): Promise<void> {
  const safeKey = sanitizeKey(key);
  try {
    await getDynamoDBClient().send(new DeleteCommand({
      TableName: TABLE,
      Key: { PK: `IDEMPOTENCY#${safeKey}`, SK: 'LOCK' },
      // Only delete if still IN_PROGRESS (not completed)
      ConditionExpression: '#status = :inProgress',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':inProgress': 'IN_PROGRESS' },
    }));
  } catch {
    // Ignore errors - lock might already be released or completed
  }
}
