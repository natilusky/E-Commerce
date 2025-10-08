import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Order } from 'src/order/entity/order.entity';
import { User, UserCategory, UserRole } from 'src/user/entity/user.entity';
import { Between, Repository } from 'typeorm';

@Injectable()
export class DashboardService {
    constructor(
        @InjectRepository(Order)
        private readonly orderRepo: Repository<Order>,
    ) { }



    // async getSalesByDate(dateStr?: string) {
    //     let targetDate: Date;

    //     if (dateStr) {
    //         targetDate = new Date(dateStr);
    //         if (isNaN(targetDate.getTime())) {
    //             throw new BadRequestException('Invalid date format');
    //         }
    //     } else {
    //         targetDate = new Date();
    //     }

    //     const start = new Date(targetDate);
    //     start.setHours(0, 0, 0, 0);
    //     const end = new Date(targetDate);
    //     end.setHours(23, 59, 59, 999);

    //     const orders = await this.orderRepo.find({
    //         where: { createdAt: Between(start, end) },
    //         relations: ['user'],
    //     });

    //     let totalSales = 0;
    //     let vegetableSales = 0;
    //     let fishSales = 0;
    //     let creditDueAmount = 0;
    //     let homeDeliveryTotal = 0;

    //     for (const order of orders) {
    //         const userCategory = order.user?.category;

    //         const grandTotal = Number(order.grandTotal || 0);
    //         const dueAmount = Number(order.amountToBePaid || 0);

    //         totalSales += grandTotal;

    //         if (
    //             userCategory === UserCategory.VEGETABLE_BILLING ||
    //             userCategory === UserCategory.VEGETABLE_POS
    //         ) {
    //             vegetableSales += grandTotal;
    //         }

    //         if (userCategory === UserCategory.FISH_BILLING) {
    //             fishSales += grandTotal;
    //         }

    //         if (order.paymentMethod === 'credit') {
    //             creditDueAmount += dueAmount;
    //         }

    //         if (order.paymentMethod === 'home delivery') {
    //             homeDeliveryTotal += grandTotal;
    //         }
    //     }

    //     return {
    //         totalSales,
    //         vegetableSales,
    //         fishSales,
    //         creditDueAmount,
    //         homeDeliveryTotal,
    //     };
    // }

    async getSalesByDate(dateStr?: string) {
        let dateFilter = {};

        if (dateStr) {
            const targetDate = new Date(dateStr);
            if (isNaN(targetDate.getTime())) {
                throw new BadRequestException('Invalid date format');
            }

            const start = new Date(targetDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(targetDate);
            end.setHours(23, 59, 59, 999);

            dateFilter = { createdAt: Between(start, end) };
        }

        const orders = await this.orderRepo.find({
            where: dateFilter,
            relations: ['user', 'payments'], 
        });

        let totalSales = 0;
        let vegetableSales = 0;
        let fishSales = 0;
        let creditDueAmount = 0;
        let homeDeliveryCount = 0;

        for (const order of orders) {
            if (!order.billNumber) continue;
            const userCategory = order.user?.category;

            totalSales += Number(order.grandTotal || 0);

            if (
                userCategory === UserCategory.VEGETABLE_BILLING ||
                userCategory === UserCategory.VEGETABLE_POS
            ) {
                vegetableSales += Number(order.grandTotal || 0);
            }

            if (userCategory === UserCategory.FISH_BILLING) {
                fishSales += Number(order.grandTotal || 0);
            }

       
            for (const payment of order.payments) {
                if (payment.method === 'credit') {
                    creditDueAmount += Number(order.amountToBePaid || 0);
                }
            }

            if (order.homeDelivery) {
                homeDeliveryCount += 1;
            }
        }

        return {
            totalSales,
            vegetableSales,
            fishSales,
            creditDueAmount, 
            homeDeliveryCount,
        };
    }












    // async getVegetableSalesBreakdown(dateStr?: string) {
    //     let dateFilter = {};

    //     if (dateStr) {
    //         const targetDate = new Date(dateStr);
    //         if (isNaN(targetDate.getTime())) {
    //             throw new BadRequestException('Invalid date format');
    //         }
    //         const start = new Date(targetDate);
    //         start.setHours(0, 0, 0, 0);
    //         const end = new Date(targetDate);
    //         end.setHours(23, 59, 59, 999);

    //         dateFilter = { createdAt: Between(start, end) };
    //     }

    //     const orders = await this.orderRepo.find({
    //         where: {
    //             ...dateFilter,
    //         },
    //         relations: ['user', 'payments'],
    //     });

    //     let totalSales = 0;
    //     let cashSales = 0;
    //     let creditSales = 0;
    //     let upiSales = 0;
    //     let homeDeliverySales = 0;
    //     let creditDueAmount = 0;
    //     let homeDeliveryDueAmount = 0;

    //     for (const order of orders) {
    //         if (!order.billNumber) continue;

    //         totalSales += Number(order.grandTotal || 0);


    //         for (const payment of order.payments) {
    //             switch (payment.method) {
    //                 case 'cash':
    //                     cashSales += Number(payment.amount || 0);
    //                     break;
    //                 case 'upi':
    //                     upiSales += Number(payment.amount || 0);
    //                     break;
    //                 // case 'home delivery':
    //                 //     homeDeliverySales += Number(payment.amount || 0);
    //                 //     homeDeliveryDueAmount += Number(order.amountToBePaid || 0);
    //                 //     break;
    //                 case 'credit':

    //                     creditSales += Number(order.grandTotal || 0);

    //                     creditDueAmount += Number(order.amountToBePaid || 0);
    //                     break;
    //             }
    //         }


    //         if (order.paymentMode && order.paidAmount && order.paidAmount > 0) {
    //             if (order.paymentMode === 'cash') {
    //                 cashSales += Number(order.paidAmount || 0);
    //             } else if (order.paymentMode === 'upi') {
    //                 upiSales += Number(order.paidAmount || 0);
    //             }
    //         }
    //     }



    //     return {
    //         totalSales,
    //         cashSales,
    //         creditSales,
    //         upiSales,
    //         homeDeliverySales,
    //         creditDueAmount,
    //         homeDeliveryDueAmount,
    //     };
    // }

    async getVegetableSalesBreakdown(dateStr?: string) {
        let dateFilter = {};

        if (dateStr) {
            const targetDate = new Date(dateStr);
            if (isNaN(targetDate.getTime())) {
                throw new BadRequestException('Invalid date format');
            }
            const start = new Date(targetDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(targetDate);
            end.setHours(23, 59, 59, 999);

            dateFilter = { createdAt: Between(start, end) };
        }

        const orders = await this.orderRepo.find({
            where: {
                ...dateFilter,
            },
            relations: ['user', 'payments'],
        });

        let totalSales = 0;
        let cashSales = 0;
        let creditSales = 0;
        let upiSales = 0;
        let creditDueAmount = 0;

        let homeDeliveryCount = 0;
        // let homeDeliverySales = 0;   
        // let homeDeliveryDueAmount = 0;

        for (const order of orders) {
            if (!order.billNumber) continue;


            if (order.user?.category !== UserCategory.VEGETABLE_BILLING) {
                continue;
            }

            totalSales += Number(order.grandTotal || 0);

            for (const payment of order.payments) {
                switch (payment.method) {
                    case 'cash':
                        cashSales += Number(payment.amount || 0);
                        break;
                    case 'upi':
                        upiSales += Number(payment.amount || 0);
                        break;
                    case 'credit':
                        creditSales += Number(order.grandTotal || 0);
                        creditDueAmount += Number(order.amountToBePaid || 0);
                        break;
                }
            }

            if (order.paymentMode && order.paidAmount && order.paidAmount > 0) {
                if (order.paymentMode === 'cash') {
                    cashSales += Number(order.paidAmount || 0);
                } else if (order.paymentMode === 'upi') {
                    upiSales += Number(order.paidAmount || 0);
                }
            }


            if (order.homeDelivery) {
                homeDeliveryCount += 1;
            }
        }
        return {
            totalSales,
            cashSales,
            creditSales,
            upiSales,
            homeDeliveryCount,
            creditDueAmount,

        };
    }






    // async getFishSalesBreakdown(dateStr?: string) {
    //     let dateFilter = {};

    //     if (dateStr) {
    //         const targetDate = new Date(dateStr);
    //         if (isNaN(targetDate.getTime())) {
    //             throw new BadRequestException('Invalid date format');
    //         }

    //         const start = new Date(targetDate);
    //         start.setHours(0, 0, 0, 0);
    //         const end = new Date(targetDate);
    //         end.setHours(23, 59, 59, 999);

    //         dateFilter = { createdAt: Between(start, end) };
    //     }

    //     const orders = await this.orderRepo.find({
    //         where: {
    //             ...dateFilter,
    //         },
    //         relations: ['user'],
    //     });

    //     let totalSales = 0;
    //     let cashSales = 0;
    //     let creditSales = 0;
    //     let upiSales = 0;
    //     let homeDeliverySales = 0;
    //     let creditDueAmount = 0;
    //     let homeDeliveryDueAmount = 0;

    //     for (const order of orders) {
    //         if (!order.billNumber) continue;

    //         totalSales += Number(order.grandTotal || 0);


    //         for (const payment of order.payments) {
    //             switch (payment.method) {
    //                 case 'cash':
    //                     cashSales += Number(payment.amount || 0);
    //                     break;
    //                 case 'upi':
    //                     upiSales += Number(payment.amount || 0);
    //                     break;
    //                 // case 'home delivery':
    //                 //     homeDeliverySales += Number(payment.amount || 0);
    //                 //     homeDeliveryDueAmount += Number(order.amountToBePaid || 0);
    //                 //     break;
    //                 case 'credit':

    //                     creditSales += Number(order.grandTotal || 0);

    //                     creditDueAmount += Number(order.amountToBePaid || 0);
    //                     break;
    //             }
    //         }


    //         if (order.paymentMode && order.paidAmount && order.paidAmount > 0) {
    //             if (order.paymentMode === 'cash') {
    //                 cashSales += Number(order.paidAmount || 0);
    //             } else if (order.paymentMode === 'upi') {
    //                 upiSales += Number(order.paidAmount || 0);
    //             }
    //         }
    //     }

    //     return {
    //         totalSales,
    //         cashSales,
    //         creditSales,
    //         upiSales,
    //         homeDeliverySales,
    //         creditDueAmount,
    //         homeDeliveryDueAmount,
    //     };
    // }




    async getFishSalesBreakdown(dateStr?: string) {
        let dateFilter = {};

        if (dateStr) {
            const targetDate = new Date(dateStr);
            if (isNaN(targetDate.getTime())) {
                throw new BadRequestException('Invalid date format');
            }

            const start = new Date(targetDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(targetDate);
            end.setHours(23, 59, 59, 999);

            dateFilter = { createdAt: Between(start, end) };
        }

        const orders = await this.orderRepo.find({
            where: {
                ...dateFilter,
            },
            relations: ['user', 'payments'],
        });

        let totalSales = 0;
        let cashSales = 0;
        let creditSales = 0;
        let upiSales = 0;
        let homeDeliveryCount = 0;
        let creditDueAmount = 0;

        for (const order of orders) {
            if (!order.billNumber) continue;


            if (order.user?.category !== UserCategory.FISH_BILLING) {
                continue;
            }

            totalSales += Number(order.grandTotal || 0);

            for (const payment of order.payments) {
                switch (payment.method) {
                    case 'cash':
                        cashSales += Number(payment.amount || 0);
                        break;
                    case 'upi':
                        upiSales += Number(payment.amount || 0);
                        break;
                    case 'credit':
                        creditSales += Number(order.grandTotal || 0);
                        creditDueAmount += Number(order.amountToBePaid || 0);
                        break;
                }
            }

            if (order.paymentMode && order.paidAmount && order.paidAmount > 0) {
                if (order.paymentMode === 'cash') {
                    cashSales += Number(order.paidAmount || 0);
                } else if (order.paymentMode === 'upi') {
                    upiSales += Number(order.paidAmount || 0);
                }
            }


            if (order.homeDelivery) {
                homeDeliveryCount += 1;
            }
        }

        return {
            totalSales,
            cashSales,
            creditSales,
            upiSales,
            homeDeliveryCount,
            creditDueAmount,
        };
    }






}
