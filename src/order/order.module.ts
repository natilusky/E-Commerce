import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { Order } from './entity/order.entity';
import { OrderItem } from './entity/OrderItem.entity';
import { Cart } from '../cart/entity/cart.entity';
import { Customer } from 'src/customer/entity/customer.entity';
import { RewardSettings } from 'src/reward-settings/entity/reward-settings.entity';
import { RewardSettingsModule } from 'src/reward-settings/reward-settings.module';
import { ProductModule } from 'src/product/product.module';
import { Product } from 'src/product/entity/product-entity';
import { BillItem } from './entity/billItem.entity';
import { BillPayment } from './entity/billPayment.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, Cart, Customer, RewardSettings, Product, BillItem, BillPayment]),
    RewardSettingsModule,
    ProductModule
  ],
  controllers: [OrderController],
  providers: [OrderService],
})
export class OrderModule { }
