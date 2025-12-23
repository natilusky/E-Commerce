#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { SharedResourcesStack } from './stacks/shared-resources.stack';
import { OrderServiceStack } from './stacks/order-service.stack';
import { PaymentServiceStack } from './stacks/payment-service.stack';
import { InventoryServiceStack } from './stacks/inventory-service.stack';

const app = new cdk.App();
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION };

const shared = new SharedResourcesStack(app, 'EcommerceShared', { env });
new OrderServiceStack(app, 'EcommerceOrder', { env, sharedResources: shared });
new PaymentServiceStack(app, 'EcommercePayment', { env, sharedResources: shared });
new InventoryServiceStack(app, 'EcommerceInventory', { env, sharedResources: shared });
