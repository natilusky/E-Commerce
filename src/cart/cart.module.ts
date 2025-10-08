import { forwardRef, Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cart } from './entity/cart.entity';
import { CartItem } from './entity/cart.item.entity';
import { Product } from 'src/product/entity/product-entity';
import { User } from 'src/user/entity/user.entity';
import { AuthModule } from 'src/auth/auth.module';
import { UserModule } from 'src/user/user.module';
import { CartService } from './cart.service';

@Module({
  imports: [TypeOrmModule.forFeature([Cart, CartItem, Product, User,]), AuthModule,
    UserModule,

  ],
  providers: [CartService],
  exports: [CartService, TypeOrmModule,],
  controllers: [CartController],
})
export class CartModule { }
