import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { UserService } from './user/user.service';
import { UserController } from './user/user.controller';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { CategoryService } from './category/category.service';
import { CategoryController } from './category/category.controller';
import { CategoryModule } from './category/category.module';
import { CategoryEntity, CategoryName } from './category/entity/category_entity';
import { ProductService } from './product/product.service';
import { ProductModule } from './product/product.module';
import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { Product } from './product/entity/product-entity';
import { CartService } from './cart/cart.service';
import { CartModule } from './cart/cart.module';
import { Cart } from './cart/entity/cart.entity';
import { CartItem } from './cart/entity/cart.item.entity';
import { User } from './user/entity/user.entity';
import { OrderService } from './order/order.service';
import { OrderModule } from './order/order.module';
import { Order } from './order/entity/order.entity';
import { DashboardService } from './dashboard/dashboard.service';
import { DashboardModule } from './dashboard/dashboard.module';
import { OrderItem } from './order/entity/OrderItem.entity';
import { CustomerService } from './customer/customer.service';
import { CustomerModule } from './customer/customer.module';
import { Customer } from './customer/entity/customer.entity';
import { RewardSettingsService } from './reward-settings/reward-settings.service';
import { RewardSettingsController } from './reward-settings/reward-settings.controller';
import { RewardSettingsModule } from './reward-settings/reward-settings.module';
import { RewardSettings } from './reward-settings/entity/reward-settings.entity';
import { CustomerPointHistory } from './customer/entity/customer-point-history.entity';
import { BillItem } from './order/entity/billItem.entity';
import { CustomerPaymentHistory } from './customer/entity/customer-payment-history.entity';
import { BillPayment } from './order/entity/billPayment.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      entities: [CategoryEntity, Product, Cart, CartItem, User, Order, OrderItem, Customer, RewardSettings, CustomerPointHistory, BillItem, CustomerPaymentHistory, BillPayment],
      autoLoadEntities: true,
      synchronize: true,
      logging: true,
    }),


    MulterModule.register({
      storage: diskStorage({
        destination: (req, file, cb) => {
          let uploadPath = './uploads/category';
          if (file.fieldname === 'Image') {
            uploadPath = './uploads/product';
          }
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(
            null,
            file.fieldname +
            '-' +
            uniqueSuffix +
            '.' +
            file.originalname.split('.').pop(),
          );
        },
      }),
      limits: { fileSize: 1024 * 1024 * 10 },
    }),


    UserModule,
    AuthModule,
    CategoryModule,
    ProductModule,
    CartModule,
    OrderModule,
    DashboardModule,
    CustomerModule,
    RewardSettingsModule,
  ],
  controllers: [AppController,],
  providers: [AppService,],
})
export class AppModule {

  constructor(private dataSource: DataSource) { }

  async onModuleInit() {
    try {

      if (this.dataSource.isInitialized) {
        console.log('Database connection established successfully.');
      } else {
        console.log('Failed to connect to the database.');
      }
    } catch (error) {
      console.error('Error during database connection:', error);
    }
  }
}
