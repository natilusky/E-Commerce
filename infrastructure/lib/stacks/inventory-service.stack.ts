import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';
import { SharedResourcesStack } from './shared-resources.stack';

interface Props extends cdk.StackProps { sharedResources: SharedResourcesStack; }

export class InventoryServiceStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: Props) {
    super(scope, id, props);
    const { sharedResources: shared } = props;

    const inventoryFn = new lambda.Function(this, 'InventoryFn', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.reserveInventory',
      code: lambda.Code.fromAsset('../packages/inventory-service/dist'),
      timeout: cdk.Duration.seconds(30),
      environment: { INVENTORY_TABLE: shared.inventoryTable.tableName },
    });

    shared.inventoryTable.grantReadWriteData(inventoryFn);
  }
}
