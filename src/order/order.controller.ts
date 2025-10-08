

import { Controller, Post, Param, Body, Req, UseGuards, Get, Query, Delete, Put, BadRequestException, ParseIntPipe, Patch } from '@nestjs/common';
import { OrderService } from './order.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateOrderDto } from '../order/dto/createOrder.dto';
import { GenerateBillDto } from './dto/generate-bill.dto';
import { CategoryName } from 'src/category/entity/category_entity';
import { UpdateOrderDto } from './dto/update-order.dto';

@Controller('api/orders')
export class OrderController {
    constructor(private readonly orderService: OrderService) { }

    // @UseGuards(JwtAuthGuard)
    // @Post('place')
    // async placeOrder(
    //     @Body() createOrderDto: CreateOrderDto,
    //     @Req() req,
    // ) {
    //     const userId = req.user.id;
    //     const result = await this.orderService.placeOrder(
    //         userId,
    //         createOrderDto,
    //     );
    //     return {
    //         statusCode: 201,
    //         message: 'Order placed successfully',
    //         data: result,
    //     };
    // }

    @UseGuards(JwtAuthGuard)
    @Post('place')
    async placeOrder(@Req() req) {
        const userId = req.user.id;
        const result = await this.orderService.placeOrder(userId);
        return {
            statusCode: 201,
            message: 'Order placed successfully',
            data: result,
        };
    }


    @UseGuards(JwtAuthGuard)
    @Patch(':orderId/update')
    async updateOrder(
        @Param('orderId') orderId: number,
        @Req() req,
        @Body() dto: UpdateOrderDto,
    ) {
        const userId = req.user.id;
        const result = await this.orderService.updateOrder(orderId, userId, dto);
        return {
            statusCode: 200,
            message: 'Order updated successfully',
            data: result,
        };
    }


    // @Get('get-bill')
    // async getBill(@Body() body: { orderId: number }) {
    //     const bill = await this.orderService.getOrderBill(body.orderId);
    //     return {
    //         statusCode: 200,
    //         message: 'Order bill retrieved successfully',
    //         data: bill,
    //     };
    // }


    @Get('get-bill/:orderId')
    async getBill(@Param('orderId') orderId: string) {
        const id = parseInt(orderId, 10);

        if (isNaN(id)) {
            throw new BadRequestException('Invalid orderId');
        }

        const bill = await this.orderService.getOrderBill(id);

        return {
            statusCode: 200,
            message: 'Order bill retrieved successfully',
            data: bill,
        };
    }


    // @Get('get-all-bills')
    // async getAllBills(
    //     @Query('page') page = '1',
    //     @Query('limit') limit = '10',
    //     @Query('category') category?: string | string[],

    // ) {
    //     const pageNum = Math.max(1, parseInt(page));
    //     const limitNum = Math.max(1, parseInt(limit));

    //     const result = await this.orderService.getAllOrderBills(pageNum, limitNum, category);
    //     return {
    //         statusCode: 200,
    //         message: 'Paginated order bills retrieved successfully',
    //         ...result,
    //     };
    // }

    @Get('get-all-bills')
    async getAllBills(
        @Query('page') page = '1',
        @Query('limit') limit = '10',
        @Query('category') category?: string | string[],
        @Query('date') date?: string,
    ) {
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.max(1, parseInt(limit));

        const result = await this.orderService.getAllOrderBills(pageNum, limitNum, category, date);

        return {
            statusCode: 200,
            message: 'Paginated order bills retrieved successfully',
            ...result,
        };
    }









    // @UseGuards(JwtAuthGuard)
    // @Post('generate-bill/:orderId')
    // async generateBill(
    //     @Param('orderId') orderId: string,
    //     @Body() dto: GenerateBillDto,
    //     @Req() req,
    // ) {
    //     const userId = req.user.id;
    //     const numericOrderId = parseInt(orderId, 10);
    //     if (isNaN(numericOrderId)) {
    //         throw new BadRequestException('Invalid orderId');
    //     }
    //     const result = await this.orderService.generateBill(userId, numericOrderId, dto);
    //     return {
    //         statusCode: 200,
    //         message: 'Bill generated successfully',
    //         data: result,
    //     };
    // }

    @UseGuards(JwtAuthGuard)
    @Post('generate-bill/:orderId')
    async generateBill(
        @Param('orderId') orderId: string,
        @Body() dto: GenerateBillDto,
        @Req() req,
    ) {
        const userId = req.user.id;
        const numericOrderId = parseInt(orderId, 10);

        if (isNaN(numericOrderId)) {
            throw new BadRequestException('Invalid orderId');
        }

        const result = await this.orderService.generateBill(numericOrderId, dto, userId);

        return {
            statusCode: 200,
            message: 'Bill generated successfully',
            data: result,
        };
    }




    // @Get()
    // async getAll(
    //     @Query('page') page = '1',
    //     @Query('limit') limit = '10'
    // ) {
    //     const pageNumber = parseInt(page, 10);
    //     const limitNumber = parseInt(limit, 10);

    //     const result = await this.orderService.getAllOrders(pageNumber, limitNumber);

    //     return {
    //         statusCode: 200,
    //         message: 'Orders retrieved successfully',
    //         ...result,
    //     };
    // }

    @Get()
    async getAll(
        @Query('page') page = '1',
        @Query('limit') limit = '10',
        @Query('category') category?: string | string[]
    ) {
        const pageNumber = parseInt(page, 10);
        const limitNumber = parseInt(limit, 10);

        const result = await this.orderService.getAllOrders(pageNumber, limitNumber, category);

        return {
            statusCode: 200,
            message: 'Orders retrieved successfully',
            ...result,
        };
    }



    @Get('order')
    async getOrder(
        @Query('orderId') orderId?: string,
        @Query('billNumber') billNumber?: string,
    ) {
        const data = await this.orderService.getOrder({
            orderId: orderId ? Number(orderId) : undefined,
            billNumber,
        });
        return {
            statusCode: 200,
            message: 'Order fetched successfully',
            data,
        };
    }



    @Delete('delete')
    async bulkDelete(@Body() body: { orderIds: number[] }) {
        const result = await this.orderService.bulkDeleteOrders(body.orderIds);
        return {
            statusCode: 200,
            message: 'Orders deleted successfully',
            ...result,
        };
    }


    @Put('order/:orderId/payment')
    async updatePayment(
        @Param('orderId') orderId: string,
        @Body('additionalPaidAmount') additionalPaidAmount: number,
    ) {
        const updatedOrder = await this.orderService.updateOrderPayment(
            Number(orderId),
            additionalPaidAmount,
        );
        return {
            statusCode: 200,
            message: 'Payment updated successfully.',
            data: updatedOrder,
        };
    }


    @UseGuards(JwtAuthGuard)
    @Get('my-orders')
    async getMyOrders(
        @Req() req,
        @Query('page') page = 1,
        @Query('limit') limit = 10
    ) {
        const userId = req.user.id;
        const data = await this.orderService.getOrdersByUserId(userId, Number(page), Number(limit));

        return {
            statusCode: 200,
            message: 'Orders fetched successfully',
            data,
        };
    }


    @Patch('order/:orderId/item-status')
    @UseGuards(JwtAuthGuard)
    async updateOrderItemStatus(
        @Req() req: any,
        @Param('orderId') orderId: number,
        @Body('productId') productId: number,
        @Body('active') active: boolean,
    ) {
        const user = req.user;
        return this.orderService.updateOrderItemStatus(
            user.id,
            orderId,
            productId,
            active,
        );
    }




}