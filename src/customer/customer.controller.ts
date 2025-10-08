import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { CustomerService } from "./customer.service";
import { CreateCustomerDto } from "./dto/create-customer.dto";
import { BulkDeleteCustomerDto } from "./dto/bulk-delete-customer.dto";
import { UpdatePendingAmountDto } from "./dto/UpdatePendingAmount.dto";
import { OrderService } from "src/order/order.service";
import { CustomerType } from "./entity/customer.entity";

@Controller('api/customers')
export class CustomerController {
    constructor(private readonly customerService: CustomerService,
        // private readonly orderService:OrderService
        // customerPaymentHistoryRepo
    ) { }

    @Post('create')
    async createCustomer(@Body() createCustomerDto: CreateCustomerDto) {
        const customer = await this.customerService.createCustomer(
            createCustomerDto.name,
            createCustomerDto.phoneNumber,
            createCustomerDto.type,
        );

        return {
            statusCode: 201,
            message: 'Customer created successfully.',
            data: {
                id: customer.id,
                name: customer.name,
                phoneNumber: customer.phoneNumber,
                type: customer.type,
                earnedPoints: customer.type === CustomerType.INDIVIDUAL ? customer.earnedPoints : 0,
            },
        };
    }



    // @Get(':id')
    // async getCustomerById(@Param('id', ParseIntPipe) id: number) {
    //     const customer = await this.customerService.getCustomerById(id);
    //     return {
    //         statusCode: 200,
    //         message: 'Customer fetched successfully.',
    //         data: customer,
    //     };
    // }
    @Get(':id')
    async getCustomerById(
        @Param('id', ParseIntPipe) id: number,
        @Query('page') page = '1',
        @Query('limit') limit = '10'
    ) {
        const customer = await this.customerService.getCustomerById(id, Number(page), Number(limit));
        return {
            statusCode: 200,
            message: 'Customer fetched successfully.',
            data: customer,
        };
    }


    @Get()
    async searchCustomers(
        @Query('name') name?: string,
        @Query('phoneNumber') phoneNumber?: string,
    ) {
        const customers = await this.customerService.searchCustomers(name, phoneNumber);

        if (customers.length === 0) {
            return {
                statusCode: 404,
                message: 'No customer found with the given criteria.',
                data: [],
            };
        }

        return {
            statusCode: 200,
            message: 'Customers fetched successfully.',
            data: customers,
        };
    }


    @Delete('bulk-delete')
    async bulkDelete(@Body() dto: BulkDeleteCustomerDto) {
        const result = await this.customerService.bulkDeleteCustomers(dto.ids);
        return {
            statusCode: 200,
            message: `${result.deletedCount} customers deleted successfully.`,
        };
    }

    @Get(':id/usable-points')
    async getUsablePoints(@Param('id', ParseIntPipe) id: number) {
        return {
            usablePoints: await this.customerService.getUsablePointsForCustomer(id),
        };
    }

    @Patch(':id/update-pending-amount')
    async updateCustomerPendingAmount(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdatePendingAmountDto,
    ) {
        return this.customerService.updateCustomerPendingAmount(id, dto);
    }


    // @Get('customer/:customerId')
    // async getOrdersByCustomerId(
    //     @Param('customerId', ParseIntPipe) customerId: number,
    // ) {
    //     const orders = await this.orderService.getOrdersByCustomerId(customerId);
    //     return {
    //         statusCode: 200,
    //         message: 'Orders fetched successfully',
    //         data: orders,
    //     };
    // }

    @Get(':id/payment-history')
    async getCustomerPaymentHistory(@Param('id', ParseIntPipe) id: number) {
        return this.customerService.getCustomerPaymentHistory(id);
    }





}
