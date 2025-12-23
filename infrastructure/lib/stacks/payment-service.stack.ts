import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';
import { SharedResourcesStack } from './shared-resources.stack';

interface Props extends cdk.StackProps { sharedResources: SharedResourcesStack; }

export class PaymentServiceStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: Props) {
    super(scope, id, props);
    const { sharedResources: shared } = props;

    const paymentFn = new lambda.Function(this, 'PaymentFn', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.processPayment',
      code: lambda.Code.fromAsset('../packages/payment-service/dist'),
      timeout: cdk.Duration.seconds(60),
      environment: { PAYMENTS_TABLE: shared.paymentsTable.tableName },
    });

    shared.paymentsTable.grantReadWriteData(paymentFn);
  }
}
