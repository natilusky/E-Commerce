import { BadRequestException, Controller, Get, Query, Req } from "@nestjs/common";
import { DashboardService } from "./dashboard.service";
import { User } from "src/user/entity/user.entity";
import { Request } from "express";

@Controller('api/dashboard')
export class DashboardController {
    constructor(private readonly dashboardService: DashboardService) { }


    // @Get('sales')
    // async getSalesByDate(@Query('date') date?: string) {
    //     try {
    //         const data = await this.dashboardService.getSalesByDate(date);
    //         return {
    //             statusCode: 200,
    //             message: `Sales fetched successfully`,
    //             data,
    //         };
    //     } catch (err) {
    //         throw new BadRequestException(err.message || 'Invalid date');
    //     }
    // }

    @Get('sales')
    async getSalesByDate(@Query('date') date?: string) {
        try {
            const data = await this.dashboardService.getSalesByDate(date);
            return {
                statusCode: 200,
                message: `Sales fetched successfully`,
                data,
            };
        } catch (err) {
            throw new BadRequestException(err.message || 'Invalid date');
        }
    }




    @Get('vegetable-sales')
    async getVegetableSales(@Query('date') date?: string) {
        const data = await this.dashboardService.getVegetableSalesBreakdown(date);
        return {
            statusCode: 200,
            message: 'Vegetable POS sales fetched successfully',
            data,
        };
    }

    @Get('fish-sales')
    async getFishSales(@Query('date') date?: string) {
        const data = await this.dashboardService.getFishSalesBreakdown(date);
        return {
            statusCode: 200,
            message: 'Fish POS sales fetched successfully',
            data,
        };
    }


}
