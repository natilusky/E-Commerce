import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Customer, CustomerType } from "./entity/customer.entity";
import { In, Repository } from "typeorm";
import { CustomerPointHistory } from "./entity/customer-point-history.entity";
import { RewardSettingsService } from "src/reward-settings/reward-settings.service";
import { UpdatePendingAmountDto } from "./dto/UpdatePendingAmount.dto";
import { Order } from "src/order/entity/order.entity";
import { CustomerPaymentHistory } from "./entity/customer-payment-history.entity";

@Injectable()
export class CustomerService {
    constructor(
        @InjectRepository(Customer)
        private readonly customerRepo: Repository<Customer>,
        @InjectRepository(CustomerPointHistory)
        private readonly customerPointHistoryRepo: Repository<CustomerPointHistory>,

        private readonly rewardSettingsService: RewardSettingsService,
        @InjectRepository(Order)
        private readonly orderRepo: Repository<Order>,
        @InjectRepository(CustomerPaymentHistory)
        private readonly customerPaymentHistoryRepo: Repository<CustomerPaymentHistory>
    ) { }

    // async createCustomer(name: string, phoneNumber: string) {
    //     const exists = await this.customerRepo.findOne({
    //         where: { name, phoneNumber },
    //     });
    //     if (exists) {
    //         throw new BadRequestException('Customer already exists.');
    //     }

    //     const customer = this.customerRepo.create({
    //         name,
    //         phoneNumber,
    //         earnedPoints: 0,
    //     });
    //     await this.customerRepo.save(customer);
    //     return customer;
    // }

    async createCustomer(name: string, phoneNumber: string, type: CustomerType) {
        const exists = await this.customerRepo.findOne({
            where: { name, phoneNumber },
        });
        if (exists) {
            throw new BadRequestException('Customer already exists.');
        }

        const customer = this.customerRepo.create({
            name,
            phoneNumber,
            type,
            earnedPoints: 0,
        });

        await this.customerRepo.save(customer);
        return customer;
    }







    // async getCustomerById(id: number, page = 1, limit = 10) {
    //     const customer = await this.customerRepo.findOne({
    //         where: { id },
    //         relations: ['orders', 'customerPointHistory'],
    //     });

    //     if (!customer) {
    //         throw new NotFoundException('Customer not found.');
    //     }

    //     const totalPendingAmount = customer.orders.reduce((sum, order) => {
    //         return sum + Number(order.amountToBePaid || 0);
    //     }, 0);

    //     customer.totalPendingAmount = totalPendingAmount;
    //     await this.customerRepo.save(customer);


    //     const totalOrders = customer.orders.length;
    //     const startIndex = (page - 1) * limit;
    //     const endIndex = startIndex + limit;
    //     const paginatedOrders = customer.orders.slice(startIndex, endIndex);

    //     const paymentHistory = await this.customerPaymentHistoryRepo.find({
    //         where: { customer: { id } },
    //         relations: ['order'],
    //         order: { paidAt: 'DESC' },
    //     });


    //     const ordersSummary = paginatedOrders.map(order => ({

    //         orderId: order.id,
    //         billNumber: order.billNumber || 'Not Generated',
    //         totalAmount: order.totalAmount,
    //         grandTotal: order.grandTotal,
    //         paidAmount: order.paidAmount,
    //         amountToBePaid: order.amountToBePaid,
    //         paymentMethod: order.paymentMethod || 'Not Selected',
    //         status: Number(order.amountToBePaid) === 0 ? 'completed' : 'incomplete payment',
    //         createdAt: order.createdAt,
    //         payments: relatedPayments,
    //     }));

    //     return {
    //         id: customer.id,
    //         name: customer.name,
    //         phoneNumber: customer.phoneNumber,
    //         earnedPoints: customer.earnedPoints,
    //         totalPendingAmount,
    //         orders: ordersSummary,
    //         pagination: {
    //             totalOrders,
    //             currentPage: page,
    //             limit,
    //             totalPages: Math.ceil(totalOrders / limit),
    //         },
    //     };
    // }

    async getCustomerById(id: number, page = 1, limit = 10) {
        const customer = await this.customerRepo.findOne({
            where: { id },
            relations: ['orders', 'pointHistory'],
        });

        if (!customer) {
            throw new NotFoundException('Customer not found.');
        }

        const totalPendingAmount = customer.orders.reduce((sum, order) => {
            return sum + Number(order.amountToBePaid || 0);
        }, 0);

        customer.totalPendingAmount = totalPendingAmount;
        await this.customerRepo.save(customer);

        const totalOrders = customer.orders.length;
        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedOrders = customer.orders.slice(startIndex, endIndex);

        const paymentHistory = await this.customerPaymentHistoryRepo.find({
            where: { customer: { id } },
            relations: ['order'],
            order: { paidAt: 'DESC' },
        });

        const ordersSummary = paginatedOrders.map(order => {
            const relatedPayments = paymentHistory
                .filter(payment => payment.order?.id === order.id)
                .map(payment => ({
                    id: payment.id,
                    amountPaid: payment.paidAmount,
                    paymentMethod: payment.order?.paymentMethod || 'Not Selected',
                    balanceRemaining: payment.balanceRemaining,
                    paidAt: payment.paidAt,
                }));

            return {
                orderId: order.id,
                billNumber: order.billNumber || 'Not Generated',
                totalAmount: order.totalAmount,
                grandTotal: order.grandTotal,
                paidAmount: order.paidAmount,
                amountToBePaid: order.amountToBePaid,
                paymentMethod: order.paymentMethod || 'Not Selected',
                status: Number(order.amountToBePaid) === 0 ? 'completed' : 'incomplete payment',
                createdAt: order.createdAt,
                payments: relatedPayments,
            };
        });

        return {
            id: customer.id,
            name: customer.name,
            phoneNumber: customer.phoneNumber,
            earnedPoints: customer.earnedPoints,
            type: customer.type,
            totalPendingAmount,
            orders: ordersSummary,
            pagination: {
                totalOrders,
                currentPage: page,
                limit,
                totalPages: Math.ceil(totalOrders / limit),
            },
        };
    }








    // async searchCustomers(name?: string, phoneNumber?: string) {
    //     const query = this.customerRepo.createQueryBuilder('customer');

    //     if (name) {
    //         query.andWhere('customer.name ILIKE :name', { name: `${name}%` });
    //     }
    //     if (phoneNumber) {
    //         query.andWhere('customer.phoneNumber ILIKE :phoneNumber', { phoneNumber: `${phoneNumber}%` });
    //     }

    //     const customers = await query.getMany();
    //     return customers;
    // }

    async searchCustomers(name?: string, phoneNumber?: string) {
        const query = this.customerRepo.createQueryBuilder('customer')
            .leftJoinAndSelect('customer.orders', 'orders')
            .where('1 = 1');

        if (name) {
            query.andWhere('customer.name ILIKE :name', { name: `${name}%` });
        }
        if (phoneNumber) {
            query.andWhere('customer.phoneNumber ILIKE :phoneNumber', { phoneNumber: `${phoneNumber}%` });
        }

        const customers = await query.getMany();


        const formatted = customers.map(customer => {
            const totalPendingAmount = customer.orders?.reduce((sum, order) => {
                return sum + Number(order.amountToBePaid || 0);
            }, 0) || 0;

            return {
                id: customer.id,
                name: customer.name,
                phoneNumber: customer.phoneNumber,
                earnedPoints: customer.earnedPoints,
                type: customer.type,
                isDeleted: customer.isDeleted,
                totalPendingAmount: totalPendingAmount.toString(),
            };
        });

        return formatted;
    }




    async bulkDeleteCustomers(ids: number[]) {
        const customers = await this.customerRepo.findBy({ id: In(ids) });

        if (!customers.length) {
            throw new NotFoundException('No customers found for deletion.');
        }

        for (const customer of customers) {
            customer.isDeleted = true;
        }

        await this.customerRepo.save(customers);

        return { deletedCount: customers.length };

    }

    async getUsablePointsForCustomer(customerId: number): Promise<number> {
        const settings = await this.rewardSettingsService.getSettings();
        const validityMonths = settings.pointValidityMonths;

        const allPoints = await this.customerPointHistoryRepo.find({
            where: { customer: { id: customerId }, used: false },
            relations: ['customer'], // important if you’re querying by nested relation
        });

        const now = new Date();
        const validPoints = allPoints.filter(ph => {
            const expiryDate = new Date(ph.earnedAt);
            expiryDate.setMonth(expiryDate.getMonth() + validityMonths);
            return expiryDate > now;
        });

        const totalUsablePoints = validPoints.reduce((sum, ph) => sum + ph.points, 0);
        return totalUsablePoints;
    }

    async updateCustomerPendingAmount(id: number, dto: UpdatePendingAmountDto) {
        const customer = await this.customerRepo.findOne({
            where: { id },
            relations: ['orders'],
        });

        if (!customer) {
            throw new NotFoundException('Customer not found.');
        }

        const inputAmount = dto.totalPendingAmount;


        if (inputAmount > customer.totalPendingAmount) {
            throw new BadRequestException(
                `Entered amount ₹${inputAmount} exceeds the customer's total pending amount ₹${customer.totalPendingAmount}`,
            );
        }

        let amountLeft = inputAmount;

        for (const order of customer.orders) {
            if (amountLeft <= 0) break;

            const pending = Number(order.amountToBePaid);
            if (pending > 0) {
                const deduction = Math.min(pending, amountLeft);
                order.amountToBePaid = pending - deduction;
                amountLeft -= deduction;
                await this.orderRepo.save(order);


                const paymentHistory = this.customerPaymentHistoryRepo.create({
                    customer,
                    order,
                    paidAmount: deduction,
                    balanceRemaining: order.amountToBePaid,
                    amountPaid: inputAmount,
                });

                await this.customerPaymentHistoryRepo.save(paymentHistory);
            }
        }



        const updatedPendingTotal = customer.orders.reduce((sum, order) => {
            return sum + Number(order.amountToBePaid || 0);
        }, 0);

        customer.totalPendingAmount = updatedPendingTotal;
        // amountPaid: inputAmount;
        await this.customerRepo.save(customer);

        return {
            statusCode: 200,
            message: 'Pending amount updated and recalculated successfully.',
            data: {
                customerId: customer.id,
                customerName: customer.name,
                customerPhoneNumber: customer.phoneNumber,
                amountPaid: inputAmount,
                remainingPendingAmount: updatedPendingTotal,
                totalPendingAmount: updatedPendingTotal,
            },
        };
    }


    async getCustomerPaymentHistory(customerId: number) {
        return this.customerPaymentHistoryRepo.find({
            where: { customer: { id: customerId } },
            relations: ['order'],
            order: { paidAt: 'DESC' },
        });
    }




}
