import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import { Construct } from 'constructs';
import { SharedResourcesStack } from './shared-resources.stack';

interface Props extends cdk.StackProps { sharedResources: SharedResourcesStack; }

export class OrderServiceStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: Props) {
    super(scope, id, props);
    const { sharedResources: shared } = props;

    // Lambda for all order operations
    const orderFn = new lambda.Function(this, 'OrderFn', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('../packages/order-service/dist'),
      timeout: cdk.Duration.seconds(30),
      environment: {
        ORDERS_TABLE: shared.ordersTable.tableName,
        IDEMPOTENCY_TABLE: shared.idempotencyTable.tableName,
        EVENT_BUS_NAME: shared.eventBus.eventBusName,
      },
    });

    shared.ordersTable.grantReadWriteData(orderFn);
    shared.idempotencyTable.grantReadWriteData(orderFn);
    shared.eventBus.grantPutEventsTo(orderFn);

    // API Gateway
    const api = new apigateway.RestApi(this, 'Api', { restApiName: 'Order API' });
    const orders = api.root.addResource('orders');
    orders.addMethod('POST', new apigateway.LambdaIntegration(orderFn));
    orders.addMethod('GET', new apigateway.LambdaIntegration(orderFn));
    orders.addResource('{orderId}').addMethod('GET', new apigateway.LambdaIntegration(orderFn));

    new cdk.CfnOutput(this, 'ApiUrl', { value: api.url });
  }
}
