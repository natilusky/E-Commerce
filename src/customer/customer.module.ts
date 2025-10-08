import { Module } from '@nestjs/common';
import { CustomerController } from './customer.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './entity/customer.entity';
import { CustomerService } from './customer.service';
import { RewardSettingsModule } from 'src/reward-settings/reward-settings.module';
import { CustomerPointHistory } from './entity/customer-point-history.entity';
import { Order } from 'src/order/entity/order.entity';
import { OrderModule } from 'src/order/order.module';
import { CustomerPaymentHistory } from './entity/customer-payment-history.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Customer,
      CustomerPointHistory,
      Order,
      CustomerPaymentHistory,
    ]),
    RewardSettingsModule,
    OrderModule,
  ],
  providers: [CustomerService],
  controllers: [CustomerController],
  exports: [TypeOrmModule],
})
export class CustomerModule { }

