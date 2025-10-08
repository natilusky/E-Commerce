// cart.controller.ts
import { Controller, Post, Body, UseGuards, Req, Delete, Param, ParseIntPipe, Patch, Get, BadRequestException } from '@nestjs/common';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { User } from 'src/user/entity/user.entity';
import { RemoveCartDto } from './dto/remove-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

@Controller('api/cart')
export class CartController {
    constructor(private cartService: CartService) { }


    @Post('add')
    @UseGuards(JwtAuthGuard)
    async addToCart(@Req() req, @Body() dto: AddToCartDto) {
        if (!req.user || !req.user.id) {
            throw new BadRequestException('User is not authenticated');
        }
        return this.cartService.addToCart(req.user, dto);
    }





    // @Patch('remove')
    // @UseGuards(JwtAuthGuard)
    // async removeFromCart(
    //     @Req() req: Request,
    //     @Body('productId', ParseIntPipe) productId: number,
    //     @Body('quantity') quantity?: number,
    // ) {
    //     const user = req.user as User;
    //     return this.cartService.removeFromCart(user.id, productId, quantity);
    // }

    @Delete('remove')
    @UseGuards(JwtAuthGuard)
    async removeFromCart(
        @Req() req: Request,
        @Body() dto: RemoveCartDto,
    ) {
        const user = req.user as User;
        return this.cartService.removeFromCart(user, dto);
    }





    @UseGuards(JwtAuthGuard)
    @Get('get')
    async getCart(@Req() req: Request) {
        const user = req.user as User;
        return this.cartService.getCart(user);
    }


    @Patch('update')
    @UseGuards(JwtAuthGuard)
    async updateCart(
        @Req() req: Request,
        @Body() dto: UpdateCartDto,
    ) {
        const user = req.user as User;
        return this.cartService.updateCartItem(user, dto);
    }


    @Patch('activate')
    @UseGuards(JwtAuthGuard)
    async updateProductStatus(
        @Req() req: Request,
        @Body('productId') productId: number,
        @Body('active') active: boolean,   
    ) {
        const user = req.user as User;
        return this.cartService.updateCartItemStatus(user, productId, active);
    }




}
