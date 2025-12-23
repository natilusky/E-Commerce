# E-Commerce Microservices Architecture

## System Architecture Diagram

```mermaid
flowchart TB
    subgraph clients [Clients]
        Web[Web App]
        Mobile[Mobile App]
    end

    subgraph api [API Layer]
        APIGW[API Gateway + WAF]
        Cognito[Cognito]
    end

    subgraph saga [Saga Orchestration]
        SF[Step Functions]
    end

    subgraph services [Microservices]
        Order[Order Service]
        Pricing[Pricing Service]
        Inventory[Inventory Service]
        Payment[Payment Service]
        Invoice[Invoice Service]
        Shipment[Shipment Service]
        Notification[Notification Service]
    end

    subgraph eventbus [Event Bus]
        EB[EventBridge]
    end

    subgraph queues [SQS Queues]
        NotifQ[Notification Queue]
        AnalyticsQ[Analytics Queue]
        DLQ[Dead Letter Queues]
    end

    subgraph data [Data Layer]
        DDB[(DynamoDB)]
        S3[S3]
        Cache[(ElastiCache)]
    end

    subgraph external [External APIs]
        Stripe[Stripe / PayPal]
        Carriers[FedEx / DHL]
        Email[SES / SNS]
    end

    Web --> APIGW
    Mobile --> APIGW
    APIGW <--> Cognito
    APIGW --> Order

    Order --> Pricing
    Order -->|starts| SF

    SF --> Inventory
    SF --> Payment
    SF --> Invoice
    SF --> Shipment
    SF --> Notification

    Order --> EB
    Payment --> EB
    Shipment --> EB
    Inventory --> EB

    EB --> NotifQ
    EB --> AnalyticsQ
    NotifQ --> Notification
    NotifQ -.-> DLQ
    AnalyticsQ -.-> DLQ

    Pricing --> Cache
    services --> DDB
    Invoice --> S3

    Payment --> Stripe
    Shipment --> Carriers
    Notification --> Email
```

---

## Order Saga Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> ValidateOrder

    ValidateOrder --> ReserveInventory: Valid
    ValidateOrder --> Failed: Invalid

    ReserveInventory --> ProcessPayment: Reserved
    ReserveInventory --> Failed: No Stock

    ProcessPayment --> GenerateInvoice: Paid
    ProcessPayment --> CompensatePayment: Declined

    GenerateInvoice --> CreateShipment: Invoice Ready
    GenerateInvoice --> CompensateInvoice: Error

    CreateShipment --> SendNotification: Shipped
    CreateShipment --> CompensateShipment: Carrier Down

    SendNotification --> Completed: Done
    SendNotification --> Completed: Notification Failed

    Completed --> [*]

    state CompensateShipment {
        [*] --> TryFallbackCarrier
        TryFallbackCarrier --> RefundPayment
        RefundPayment --> ReleaseStock
        ReleaseStock --> [*]
    }

    state CompensateInvoice {
        [*] --> RefundPayment2: Refund
        RefundPayment2 --> ReleaseStock2
        ReleaseStock2 --> [*]
    }

    state CompensatePayment {
        [*] --> ReleaseStock3
        ReleaseStock3 --> [*]
    }

    CompensateShipment --> Failed
    CompensateInvoice --> Failed
    CompensatePayment --> Failed

    Failed --> [*]
```

### Saga Steps

| Step | Timeout | On Failure |
|------|---------|------------|
| ValidateOrder | 10s | Reject immediately |
| ReserveInventory | 30s | Return error |
| ProcessPayment | 60s | Release inventory |
| GenerateInvoice | 30s | Refund + release |
| CreateShipment | 45s | Try fallback carrier |
| SendNotification | 15s | Log and continue |

---

## Event Flow Detail

```mermaid
flowchart LR
    subgraph publishers [All Services Publish Events]
        O[Order Service]
        P[Payment Service]
        S[Shipment Service]
        I[Inventory Service]
    end

    subgraph bus [EventBridge]
        EB[Event Router]
    end

    subgraph queues [One Queue Per Consumer]
        NQ[Notification Queue]
        AQ[Analytics Queue]
    end

    subgraph consumers [Consumers]
        NL[Notification Lambda]
        AL[Analytics Lambda]
    end

    O --> EB
    P --> EB
    S --> EB
    I --> EB

    EB --> NQ
    EB --> AQ

    NQ --> NL
    AQ --> AL
```

### Event Types

| Service | Events Published |
|---------|-----------------|
| Order | order.created, order.cancelled |
| Payment | payment.succeeded, payment.failed |
| Shipment | shipment.created, shipment.delivered |
| Inventory | inventory.reserved, inventory.low_stock |
