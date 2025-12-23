# E-Commerce Microservices (Home Task)

Simple event-driven e-commerce system demonstrating key patterns.

## Architecture

```
Client → API Gateway → Order Service → Step Functions Saga
                                              │
                              ┌───────────────┼───────────────┐
                              ▼               ▼               ▼
                         Inventory       Payment         (on failure)
                          Service        Service        → Compensation
```

## Key Patterns Demonstrated

### 1. Idempotency (Order Service)
```typescript
// Prevents duplicate orders on retries
const idemKey = headers['x-idempotency-key'];
// Check → Lock → Process → Complete
```

### 2. Saga Pattern (Step Functions)
```
Reserve Inventory → Process Payment → Success
        ↓ (on failure)        ↓ (on failure)
   OrderFailed          Release Inventory → OrderFailed
```

### 3. Atomic Transactions (Inventory)
```typescript
// All-or-nothing using DynamoDB TransactWriteCommand
await TransactWriteCommand({ TransactItems: [...] });
```

## Project Structure

```
packages/
├── shared/aws-utils/    # DynamoDB client, ID generation
├── order-service/       # Order CRUD with idempotency
├── inventory-service/   # Atomic stock reservation
└── payment-service/     # Stripe integration
infrastructure/
└── lib/stacks/          # CDK infrastructure
```

## API

```
POST /orders              Create order (requires x-idempotency-key)
GET  /orders?customerId=  List customer orders
GET  /orders/{id}         Get order details
```

## Deploy

```bash
pnpm install && pnpm build
cd infrastructure && cdk deploy --all
```
