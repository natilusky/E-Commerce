import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { Cart } from '../cart/entity/cart.entity';
import { Order } from './entity/order.entity';
import { OrderItem } from './entity/OrderItem.entity';
import { CreateOrderDto, PaymentMethod, PaymentMode } from './dto/createOrder.dto';
import { Customer, CustomerType } from 'src/customer/entity/customer.entity';
import { GenerateBillDto } from './dto/generate-bill.dto';
import { RewardSettingsService } from 'src/reward-settings/reward-settings.service';
import { CategoryName } from 'src/category/entity/category_entity';
import { Product } from 'src/product/entity/product-entity';
import { ConfigService } from '@nestjs/config';
import { BillItem } from './entity/billItem.entity';
import { RewardSettings } from 'src/reward-settings/entity/reward-settings.entity';
import { BillPayment } from './entity/billPayment.entity';
import { generate } from 'rxjs';
import { UpdateOrderDto } from './dto/update-order.dto';



@Injectable()
export class OrderService {
    constructor(
        @InjectRepository(Cart)
        private readonly cartRepo: Repository<Cart>,
        @InjectRepository(Order)
        private readonly orderRepo: Repository<Order>,
        @InjectRepository(OrderItem)
        private readonly orderItemRepo: Repository<OrderItem>,
        @InjectRepository(Customer)
        private readonly customerRepo: Repository<Customer>,
        private readonly rewardSettingsService: RewardSettingsService,
        @InjectRepository(Product)
        private readonly productRepo: Repository<Product>,
        private readonly configService: ConfigService,
        @InjectRepository(BillItem) private readonly billItemRepo: Repository<BillItem>,
        @InjectRepository(BillPayment) private billPaymentRepo: Repository<BillPayment>,
    ) { }



    // async placeOrder(userId: number) {
    //     const cart = await this.cartRepo.findOne({
    //         where: { user: { id: userId } },
    //         relations: ['items', 'items.product'],
    //     });

    //     if (!cart) throw new NotFoundException('Cart not found');

    //     const activeItems = cart.items.filter((item) => !item.inactive);
    //     if (activeItems.length === 0) {
    //         throw new BadRequestException('No active items in cart to place order');
    //     }

    //     const itemsWithTotals = activeItems.map((item) => {
    //         const pricePerKg = Number(item.product.price);
    //         const unit = item.unit ?? 'kg';
    //         const quantity = item.quantity;

    //         const total =
    //             unit === 'g'
    //                 ? pricePerKg * (quantity / 1000)
    //                 : pricePerKg * quantity;

    //         return { item, total: Number(total.toFixed(2)) };
    //     });

    //     const totalAmount = itemsWithTotals.reduce((sum, i) => sum + i.total, 0);

    //     let order = this.orderRepo.create({
    //         user: { id: userId },
    //         totalAmount,
    //         grandTotal: totalAmount,
    //         paidAmount: 0,
    //         amountToBePaid: totalAmount,
    //         status: 'draft',
    //     });

    //     order = await this.orderRepo.save(order);

    //     for (const { item } of itemsWithTotals) {
    //         const orderItem = this.orderItemRepo.create({
    //             order,
    //             product: item.product,
    //             quantity: item.quantity,
    //             price: item.product.price,
    //             unit: item.unit,
    //         });
    //         await this.orderItemRepo.save(orderItem);
    //     }

    //     await this.cartRepo.remove(cart);

    //     return {
    //         statusCode: 201,
    //         message: 'Order placed successfully',
    //         data: {
    //             orderId: order.id,
    //             totalAmount: Number(totalAmount.toFixed(2)),
    //             grandTotal: Number(totalAmount.toFixed(2)),
    //             paidAmount: 0,
    //             amountToBePaid: Number(totalAmount.toFixed(2)),
    //             items: itemsWithTotals.map(({ item, total }) => ({
    //                 productId: item.product.id,
    //                 name: item.product.name,
    //                 quantity: item.quantity,
    //                 unit: item.unit ?? 'kg',
    //                 price: item.product.price,
    //                 total: Number(total.toFixed(2)),
    //             })),
    //         },
    //     };
    // }

    async placeOrder(userId: number) {
        const cart = await this.cartRepo.findOne({
            where: { user: { id: userId } },
            relations: ['items', 'items.product'],
        });

        if (!cart) throw new NotFoundException('Cart not found');

        if (!cart.items || cart.items.length === 0) {
            throw new BadRequestException('Cart is empty');
        }


        const activeItems = cart.items.filter((item) => !item.inactive);
        if (activeItems.length === 0) {
            throw new BadRequestException('No active items in cart to place order');
        }


        const itemsWithTotals = cart.items.map((item) => {
            const pricePerKg = Number(item.product.price);
            const unit = item.unit ?? 'kg';
            const quantity = item.quantity;

            let total = 0;
            if (!item.inactive) {
                total =
                    unit === 'g'
                        ? pricePerKg * (quantity / 1000)
                        : pricePerKg * quantity;
            }

            return {
                ...item,
                total: Number(total.toFixed(2)),
            };
        });


        const totalAmount = itemsWithTotals
            .filter((i) => !i.inactive)
            .reduce((sum, i) => sum + i.total, 0);

        let order = this.orderRepo.create({
            user: { id: userId },
            totalAmount,
            grandTotal: totalAmount,
            paidAmount: 0,
            amountToBePaid: totalAmount,
            status: 'draft',
        });

        order = await this.orderRepo.save(order);


        for (const item of itemsWithTotals) {
            const orderItem = this.orderItemRepo.create({
                order,
                product: item.product,
                quantity: item.quantity,
                price: item.product.price,
                unit: item.unit,
                inactive: item.inactive,
            });
            await this.orderItemRepo.save(orderItem);
        }



        await this.cartRepo.remove(cart);

        return {
            statusCode: 201,
            message: 'Order placed successfully',
            data: {
                orderId: order.id,
                totalAmount: Number(totalAmount.toFixed(2)),
                grandTotal: Number(totalAmount.toFixed(2)),
                paidAmount: 0,
                amountToBePaid: Number(totalAmount.toFixed(2)),
                items: itemsWithTotals.map((item) => ({
                    productId: item.product.id,
                    name: item.product.name,
                    quantity: item.quantity,
                    unit: item.unit ?? 'kg',
                    price: item.product.price,
                    total: item.total,
                    inactive: item.inactive,
                })),
            },
        };
    }




    async getOrder({
        orderId,
        billNumber,
    }: {
        orderId?: number;
        billNumber?: string;
    }) {
        if (!orderId && !billNumber) {
            throw new BadRequestException('Either orderId or billNumber must be provided.');
        }

        const whereCondition: any = {};
        if (orderId) whereCondition.id = orderId;
        if (billNumber) whereCondition.billNumber = billNumber;

        const order = await this.orderRepo.findOne({
            where: whereCondition,
            relations: [
                'items',
                'items.product',
                'user',
                'customer',
                'billItems',
                'payments',
            ],
        });

        if (!order) {
            throw new NotFoundException('Order not found');
        }

        let items;
        if (order.status === 'draft') {
            items = order.items.map((item) => {
                const pricePerKg = Number(item.price);
                const qty = item.quantity;
                const unit = (item.unit ?? 'g').toLowerCase();

                const total =
                    !item.inactive
                        ? unit === 'g'
                            ? pricePerKg * (qty / 1000)
                            : pricePerKg * qty
                        : 0;

                return {
                    productId: item.product.id,
                    name: item.product?.name || '',
                    price: pricePerKg.toFixed(2),
                    quantity: qty,
                    unit,
                    total: total.toFixed(2),
                    inactive: item.inactive ?? false,
                };
            });
        } else if (order.billItems?.length > 0) {
            items = order.billItems.map((billItem) => {
                const matchingItem = order.items.find(
                    (i) => i.product.id === billItem.productId,
                );
                const unit =
                    (matchingItem as any)?.unit?.toLowerCase() === 'g' ? 'g' : 'kg';
                const price = Number(billItem.price);
                const qty = billItem.quantity;

                const inactive = matchingItem?.inactive ?? false;

                const total =
                    !inactive
                        ? unit === 'g'
                            ? price * (qty / 1000)
                            : price * qty
                        : 0;

                return {
                    productId: billItem.productId,
                    name: matchingItem?.product?.name || '',
                    price: price.toFixed(2),
                    quantity: qty,
                    unit,
                    total: total.toFixed(2),
                    inactive,
                };
            });
        } else {
            items = order.items.map((item) => {
                const pricePerKg = Number(item.price);
                const qty = item.quantity;
                const unit = (item.unit ?? 'g').toLowerCase();

                const total = !item.inactive
                    ? unit === 'g'
                        ? pricePerKg * (qty / 1000)
                        : pricePerKg * qty
                    : 0;

                return {
                    productId: item.product.id,
                    name: item.product?.name || '',
                    price: pricePerKg.toFixed(2),
                    quantity: qty,
                    unit,
                    total: total.toFixed(2),
                    inactive: item.inactive ?? false,
                };
            });
        }


        const totalQuantityInGrams = items.reduce((sum, item) => {
            if (item.inactive) return sum; // ignore inactive
            if (item.unit === 'kg') {
                return sum + item.quantity * 1000;
            } else {
                return sum + item.quantity;
            }
        }, 0);

        const totalQuantity =
            totalQuantityInGrams >= 1000
                ? `${totalQuantityInGrams / 1000} kg`
                : `${totalQuantityInGrams} g`;


        const totalAmount = items.reduce((sum, item) => sum + Number(item.total), 0);
        const grandTotal = totalAmount - Number(order.discountAmount ?? 0);


        return {
            statusCode: 200,
            message: 'Order fetched successfully',
            data: {
                orderId: order.id,
                billNumber:
                    order.billNumber ?? `BILL-${String(order.id).padStart(5, '0')}`,
                customerName: order.name,
                phoneNumber: order.phoneNumber,
                paymentMethod: order.paymentMethod ?? null,
                paymentMode: order.paymentMode ?? null,
                payments:
                    order.payments && order.payments.length > 0
                        ? order.payments.map((payment) => ({
                            method: payment.method,
                            amount: Number(payment.amount).toFixed(2),
                        }))
                        : [],
                discountAmount: Number(order.discountAmount).toFixed(2),
                totalQuantity,
                totalAmount: totalAmount.toFixed(2),
                grandTotal: grandTotal.toFixed(2),
                paidAmount: Number(order.paidAmount ?? 0).toFixed(2),
                amountToBePaid: (grandTotal - Number(order.paidAmount ?? 0)).toFixed(2),
                homeDelivery: order.homeDelivery ?? false,
                earnedPoints: order.earnedPoints ?? 0,
                pointsRedeemed: order.pointsRedeemed ?? 0,
                pointsRedeemedValue: order.pointsRedeemedValue ?? 0,
                previousPoints: order.previousPoints ?? 0,
                totalPointsAfterOrder: order.customer?.earnedPoints ?? 0,
                createdAt: order.createdAt,
                items,
            },
        };

    }



    async updateOrder(orderId: number, userId: number, dto: UpdateOrderDto) {
        const order = await this.orderRepo.findOne({
            where: { id: orderId, user: { id: userId } },
            relations: ['items', 'items.product'],
        });

        if (!order) throw new NotFoundException('Order not found');
        if (order.status !== 'draft') {
            throw new BadRequestException('Order cannot be updated once billed');
        }

        const { productId, quantity = 0, unit = 'kg' } = dto;

        const product = await this.productRepo.findOne({ where: { id: productId } });
        if (!product) throw new NotFoundException('Product not found');

        const normalizedQty = unit.toLowerCase() === 'kg' ? quantity * 1000 : quantity;

        let orderItem = order.items.find((item) => item.product.id === productId);

        if (quantity <= 0) {
            if (orderItem) {
                await this.orderItemRepo.remove(orderItem);
            }
        } else if (orderItem) {
            orderItem.quantity = normalizedQty;
            orderItem.unit = 'g';
            orderItem.price = Number(product.price);
            await this.orderItemRepo.save(orderItem);
        } else {
            orderItem = this.orderItemRepo.create({
                order,
                product,
                quantity: normalizedQty,
                price: Number(product.price),
                unit: 'g',
            });
            await this.orderItemRepo.save(orderItem);

            order.items = await this.orderItemRepo.find({
                where: { order: { id: order.id } },
                relations: ['product'],
            });
        }

        const items = await this.orderItemRepo.find({
            where: { order: { id: orderId } },
            relations: ['product'],
        });

        const totalAmount = items.reduce((sum, item) => {
            const pricePerKg = Number(item.price);
            const qtyInKg = item.quantity / 1000;
            return sum + pricePerKg * qtyInKg;
        }, 0);

        order.totalAmount = totalAmount;
        order.grandTotal = totalAmount;
        order.amountToBePaid = totalAmount - Number(order.paidAmount ?? 0);

        await this.orderRepo.save(order);

        return {
            statusCode: 200,
            message: 'Order updated successfully',
            data: {
                orderId: order.id,
                totalAmount: Number(order.totalAmount.toFixed(2)),
                grandTotal: Number(order.grandTotal.toFixed(2)),
                paidAmount: Number(order.paidAmount ?? 0),
                amountToBePaid: Number(order.amountToBePaid.toFixed(2)),
                items: items.map((i) => {
                    const qtyInGrams = i.quantity;
                    const unit = 'g';
                    const total = Number(i.price) * (qtyInGrams / 1000);

                    return {
                        productId: i.product.id,
                        name: i.product.name,
                        quantity: qtyInGrams,
                        unit,
                        price: Number(i.price),
                        total: Number(total.toFixed(2)),
                    };
                }),
            },
        };
    }




    async generateBill(orderId: number, dto: GenerateBillDto, userId: number) {
        const order = await this.orderRepo.findOne({
            where: { id: orderId },
            relations: ['items', 'items.product', 'user', 'customer'],
        });

        if (!order) throw new NotFoundException('Order not found');
        if (order.totalAmount && order.billNumber)
            throw new BadRequestException('Bill already generated for this order');

        const customer = await this.customerRepo.findOne({
            where: {
                name: dto.name,
                phoneNumber: dto.phoneNumber,
                isDeleted: false,
            },
        });

        if (!customer) throw new NotFoundException('Customer not found');

        const orderItems = order.items;
        if (!orderItems || orderItems.length === 0)
            throw new NotFoundException('No items found in this order');

        const settings = await this.rewardSettingsService.getSettings();
        const pointValue = settings?.pointValue ?? 100;
        const minRedeemablePoints = settings?.minRedeemablePoints ?? 50;

        const customPrices = new Map<number, number>();
        (dto.items ?? []).forEach(item => {
            if (item.productId && item.price !== undefined) {
                customPrices.set(item.productId, item.price);
            }
        });


        const itemsWithTotals = orderItems.map((orderItem) => {
            const productId = orderItem.product.id;
            const unit = orderItem.unit ?? 'g';
            const qty = orderItem.quantity;

            const pricePerKg = customPrices.has(productId)
                ? customPrices.get(productId)!
                : orderItem.price;

            let total = 0;
            if (!orderItem.inactive) {
                total =
                    unit === 'g'
                        ? pricePerKg * (qty / 1000)
                        : pricePerKg * qty;
            }

            return {
                productId,
                name: orderItem.product.name,
                price: pricePerKg,
                quantity: qty,
                unit,
                total: Number(total.toFixed(2)),
                inactive: orderItem.inactive ?? false,
            };
        });


        const activeItems = itemsWithTotals.filter((i) => !i.inactive);
        let totalAmount = activeItems.reduce((sum, i) => sum + i.total, 0);

        const discountAmount = dto.discountAmount || 0;
        if (discountAmount > totalAmount) {
            throw new BadRequestException('Discount amount cannot exceed total amount.');
        }

        const grandTotal = totalAmount - discountAmount;

        const usePoints = dto.usePoints ?? 0;
        const usedPointsAmount = usePoints * 1;

        if (customer.type === CustomerType.BUSINESS && usePoints > 0) {
            throw new BadRequestException('Business customers cannot redeem points.');
        }

        if (usePoints > 0) {
            if (customer.earnedPoints < minRedeemablePoints)
                throw new BadRequestException(
                    `Minimum ${minRedeemablePoints} points required in balance to use any points.`,
                );

            if (usePoints > customer.earnedPoints)
                throw new BadRequestException('Not enough points.');

            if (usePoints < 1)
                throw new BadRequestException('Minimum 1 point must be used.');
        }

        const totalPaid = dto.payments?.reduce((sum, p) => sum + p.amount, 0) ?? 0;

        if (totalPaid < 0) {
            throw new BadRequestException('Invalid paid amount. It cannot be negative.');
        }

        if (totalPaid + usedPointsAmount > grandTotal) {
            throw new BadRequestException('Paid amount + points cannot exceed grand total.');
        }

        const { homeDelivery, payments } = dto;

        if (!homeDelivery) {
            payments.forEach(payment => {
                if (!payment.method) {
                    throw new BadRequestException(
                        'Payment method is required when homeDelivery is false',
                    );
                }
            });
        }

        let earnedPoints = 0;
        if (customer.type === CustomerType.INDIVIDUAL) {
            earnedPoints = Math.floor(grandTotal / pointValue);
            customer.earnedPoints = customer.earnedPoints - usePoints + earnedPoints;
        } else {
            customer.earnedPoints = 0;
        }

        const totalPayments = dto.payments.reduce((sum, p) => sum + p.amount, 0);

        if (dto.paidAmount !== totalPayments) {
            throw new BadRequestException(
                `Paid amount (${dto.paidAmount}) does not match total payments (${totalPayments})`,
            );
        }

        await this.customerRepo.save(customer);

        const lastOrderWithBill = await this.orderRepo.findOne({
            where: { billNumber: Not(IsNull()) },
            order: { id: 'DESC' },
        });

        const nextBillNumber = lastOrderWithBill?.billNumber
            ? `BILL-${String(parseInt(lastOrderWithBill.billNumber.split('-')[1]) + 1).padStart(5, '0')}`
            : 'BILL-00001';

        order.name = dto.name;
        order.phoneNumber = dto.phoneNumber;
        order.paidAmount = totalPaid;
        order.amountToBePaid = grandTotal - totalPaid - usedPointsAmount;
        order.discountAmount = discountAmount;
        order.totalAmount = totalAmount;
        order.grandTotal = grandTotal - usedPointsAmount;
        order.earnedPoints = earnedPoints;
        order.pointsRedeemed = usePoints;
        order.pointsRedeemedValue = usedPointsAmount;
        order.previousPoints = customer.earnedPoints - earnedPoints;
        order.billNumber = nextBillNumber;
        order.user = { id: userId } as any;
        order.customer = customer;
        order.paymentMode = dto.paymentMode ?? undefined;
        order.homeDelivery = dto.homeDelivery ?? false;

        const savedOrder = await this.orderRepo.save(order);


        const savedBillItemsRaw = await Promise.all(
            activeItems.map(item =>
                this.billItemRepo.save({
                    productId: item.productId,
                    price: item.price,
                    quantity: item.quantity,
                    order: savedOrder,
                }),
            ),
        );

        if (dto.payments && dto.payments.length > 0) {
            for (const p of dto.payments) {
                await this.billPaymentRepo.save({
                    order: savedOrder,
                    method: p.method,
                    amount: p.amount,
                });
            }
        }

        const allOrders = await this.orderRepo.find({
            where: { customer: { id: customer.id } },
        });

        customer.totalPendingAmount = allOrders.reduce((sum, order) => {
            return sum + Number(order.amountToBePaid || 0);
        }, 0);

        await this.customerRepo.save(customer);

        return {
            orderId: savedOrder.id,
            billNumber: savedOrder.billNumber,
            name: savedOrder.name,
            phoneNumber: savedOrder.phoneNumber,
            totalAmount: savedOrder.totalAmount,
            grandTotal: savedOrder.grandTotal,
            paidAmount: savedOrder.paidAmount,
            amountToBePaid: savedOrder.amountToBePaid,
            discountAmount: savedOrder.discountAmount,
            earnedPoints: savedOrder.earnedPoints,
            pointsRedeemed: savedOrder.pointsRedeemed,
            pointsRedeemedValue: savedOrder.pointsRedeemedValue,
            previousPoints: savedOrder.previousPoints,
            updatedCustomerPoints: customer.earnedPoints,
            totalPendingAmount: customer.totalPendingAmount,
            items: itemsWithTotals,
            payments: dto.payments,
        };
    }







    async getOrderBill(orderId: number) {
        const order = await this.orderRepo
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.items', 'item')
            .leftJoinAndSelect('item.product', 'product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('order.billItems', 'billItem')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.customer', 'customer')
            .leftJoinAndSelect('order.payments', 'payments')
            .where('order.id = :orderId', { orderId })
            .getOne();

        if (!order) throw new NotFoundException('Order not found');


        const items = order.items.map((item) => {
            const matchingBillItem = order.billItems.find(
                (b) => b.productId === item.product.id,
            );

            const price = Number(matchingBillItem?.price ?? item.price);
            const qty = matchingBillItem?.quantity ?? item.quantity;
            const unit = (item.unit ?? 'g').toLowerCase();
            const inactive = item.inactive ?? false;

            const total =
                !inactive
                    ? unit === 'g'
                        ? price * (qty / 1000)
                        : price * qty
                    : 0;

            return {
                productId: item.product.id,
                name: item.product?.name ?? 'Unknown',
                price: price.toFixed(2),
                quantity: qty,
                unit,
                total: total.toFixed(2),
                inactive,
            };
        });

        return {
            orderId: order.id,
            billNumber: order.billNumber ?? `BILL-${String(order.id).padStart(5, '0')}`,
            customerName: order.name,
            phoneNumber: order.phoneNumber,
            paymentMethod: order.paymentMethod ?? null,
            paymentMode: order.paymentMode ?? null,
            payments: (order.payments ?? []).map((payment) => ({
                method: payment.method,
                amount: Number(payment.amount).toFixed(2),
            })),
            totalAmount: Number(order.totalAmount ?? 0).toFixed(2),
            grandTotal: Number(order.grandTotal ?? 0).toFixed(2),
            paidAmount: Number(order.paidAmount ?? 0).toFixed(2),
            amountToBePaid: Number(order.amountToBePaid ?? 0).toFixed(2),
            earnedPoints: order.earnedPoints ?? 0,
            pointsRedeemed: order.pointsRedeemed ?? 0,
            pointsRedeemedValue: order.pointsRedeemedValue ?? 0,
            previousPoints: order.previousPoints ?? 0,
            discountAmount: order.discountAmount ?? 0,
            homeDelivery: order.homeDelivery ?? false,
            totalPointsAfterOrder: order.customer?.earnedPoints ?? 0,
            createdAt: order.createdAt,
            items,
        };
    }





    // async getAllOrderBills(page = 1, limit = 10, category?: string | string[], date?: string) {
    //     const queryBuilder = this.orderRepo
    //         .createQueryBuilder('order')
    //         .leftJoinAndSelect('order.billItems', 'billItem')
    //         .leftJoinAndMapOne('billItem.product', 'product', 'product', 'product.id = billItem.productId')
    //         .leftJoinAndSelect('product.category', 'category')
    //         .leftJoinAndSelect('order.user', 'user')
    //         .leftJoinAndSelect('order.customer', 'customer')
    //         .leftJoinAndSelect('order.payments', 'payments')
    //         .orderBy('order.createdAt', 'DESC')
    //         .skip((page - 1) * limit)
    //         .take(limit);


    //     queryBuilder.andWhere('order.billNumber IS NOT NULL');

    //     if (category) {
    //         const categoryArray = Array.isArray(category) ? category : [category];
    //         queryBuilder.andWhere('category.name IN (:...categoryArray)', { categoryArray });
    //     }

    //     if (date) {
    //         const startDate = new Date(date);
    //         const endDate = new Date(date);
    //         endDate.setHours(23, 59, 59, 999);

    //         queryBuilder.andWhere('order.createdAt BETWEEN :startDate AND :endDate', {
    //             startDate,
    //             endDate,
    //         });
    //     }

    //     const [orders, total] = await queryBuilder.getManyAndCount();

    //     const bills = orders.map((order) => ({
    //         orderId: order.id,
    //         billNumber: order.billNumber,
    //         customerName: order.name,
    //         phoneNumber: order.phoneNumber,
    //         paymentMethod: order.paymentMethod,
    //         paymentMode: order.paymentMode,
    //         payments: (order.payments ?? []).map(payment => ({
    //             method: payment.method,
    //             amount: Number(payment.amount).toFixed(2),
    //         })),
    //         totalAmount: Number(order.totalAmount).toFixed(2),
    //         discountAmount: Number(order.discountAmount).toFixed(2),
    //         grandTotal: Number(order.grandTotal).toFixed(2),
    //         paidAmount: Number(order.paidAmount).toFixed(2),
    //         amountToBePaid: Number(order.amountToBePaid).toFixed(2),
    //         earnedPoints: order.earnedPoints,
    //         pointsRedeemed: order.pointsRedeemed,
    //         pointsRedeemedValue: order.pointsRedeemedValue,
    //         previousPoints: order.previousPoints,
    //         totalPointsAfterOrder: order.customer?.earnedPoints,
    //         homeDelivery: order.homeDelivery ?? false,
    //         createdAt: order.createdAt,
    //         items: order.billItems.map((item) => {
    //             const pricePerKg = Number(item.price);
    //             const quantityInGrams = item.quantity;
    //             const total = (pricePerKg * quantityInGrams) / 1000;

    //             return {
    //                 productId: item.productId,
    //                 name: item['product']?.name ?? 'Unknown',
    //                 price: pricePerKg.toFixed(2),
    //                 quantity: quantityInGrams,
    //                 total: total.toFixed(2),
    //             };
    //         }),
    //     }));

    //     return {
    //         data: bills,
    //         total,
    //         page,
    //         limit,
    //         totalPages: Math.ceil(total / limit),
    //     };
    // }


    async getAllOrderBills(page = 1, limit = 10, category?: string | string[], date?: string) {
        const queryBuilder = this.orderRepo
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.items', 'item')
            .leftJoinAndSelect('item.product', 'product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('order.billItems', 'billItem')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.customer', 'customer')
            .leftJoinAndSelect('order.payments', 'payments')
            .orderBy('order.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit);

        queryBuilder.andWhere('order.billNumber IS NOT NULL');

        if (category) {
            const categoryArray = Array.isArray(category) ? category : [category];
            queryBuilder.andWhere('category.name IN (:...categoryArray)', { categoryArray });
        }

        if (date) {
            const startDate = new Date(date);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);

            queryBuilder.andWhere('order.createdAt BETWEEN :startDate AND :endDate', {
                startDate,
                endDate,
            });
        }

        const [orders, total] = await queryBuilder.getManyAndCount();

        const bills = orders.map((order) => {

            const items = order.items.map((item) => {
                const matchingBillItem = order.billItems.find(
                    (b) => b.productId === item.product.id,
                );

                const price = Number(matchingBillItem?.price ?? item.price);
                const qty = matchingBillItem?.quantity ?? item.quantity;
                const unit = (item.unit ?? 'g').toLowerCase();

                const inactive = item.inactive ?? false;

                const total =
                    !inactive
                        ? unit === 'g'
                            ? price * (qty / 1000)
                            : price * qty
                        : 0;

                return {
                    productId: item.product.id,
                    name: item.product?.name ?? 'Unknown',
                    price: price.toFixed(2),
                    quantity: qty,
                    unit,
                    total: total.toFixed(2),
                    inactive,
                };
            });

            return {
                orderId: order.id,
                billNumber: order.billNumber,
                customerName: order.name,
                phoneNumber: order.phoneNumber,
                paymentMethod: order.paymentMethod,
                paymentMode: order.paymentMode,
                payments: (order.payments ?? []).map((payment) => ({
                    method: payment.method,
                    amount: Number(payment.amount).toFixed(2),
                })),
                totalAmount: Number(order.totalAmount).toFixed(2),
                discountAmount: Number(order.discountAmount).toFixed(2),
                grandTotal: Number(order.grandTotal).toFixed(2),
                paidAmount: Number(order.paidAmount).toFixed(2),
                amountToBePaid: Number(order.amountToBePaid).toFixed(2),
                earnedPoints: order.earnedPoints,
                pointsRedeemed: order.pointsRedeemed,
                pointsRedeemedValue: order.pointsRedeemedValue,
                previousPoints: order.previousPoints,
                totalPointsAfterOrder: order.customer?.earnedPoints,
                homeDelivery: order.homeDelivery ?? false,
                createdAt: order.createdAt,
                items,
            };
        });

        return {
            data: bills,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }





    // async getAllOrders(page = 1, limit = 10, category?: string | string[]) {
    //     const queryBuilder = this.orderRepo
    //         .createQueryBuilder('order')
    //         .leftJoinAndSelect('order.items', 'item')
    //         .leftJoinAndSelect('item.product', 'product')
    //         .leftJoinAndSelect('product.category', 'category')
    //         .leftJoinAndSelect('order.user', 'user')
    //         .leftJoinAndSelect('order.billItems', 'billItem')
    //         .leftJoinAndSelect('order.payments', 'payment')
    //         .orderBy('order.createdAt', 'DESC')
    //         .skip((page - 1) * limit)
    //         .take(limit);

    //     if (category) {
    //         const categoryArray = Array.isArray(category) ? category : [category];
    //         queryBuilder.andWhere('category.name IN (:...categoryArray)', { categoryArray });
    //     }

    //     const [orders, total] = await queryBuilder.getManyAndCount();

    //     const data = orders.map((order) => {
    //         let items;

    //         if (order.billItems?.length > 0) {

    //             items = order.billItems.map((billItem) => {
    //                 const matchingItem = order.items.find(
    //                     (i) => i.product.id === billItem.productId,
    //                 );
    //                 const unit =
    //                     (matchingItem as any)?.unit?.toLowerCase() === 'g' ? 'g' : 'kg';
    //                 const price = Number(billItem.price);
    //                 const qty = billItem.quantity;

    //                 const inactive = matchingItem?.inactive ?? false;

    //                 const total =
    //                     !inactive
    //                         ? unit === 'g'
    //                             ? price * (qty / 1000)
    //                             : price * qty
    //                         : 0;

    //                 return {
    //                     productId: billItem.productId,
    //                     name: matchingItem?.product?.name || '',
    //                     price: price.toFixed(2),
    //                     quantity: qty,
    //                     unit,
    //                     total: total.toFixed(2),
    //                     inactive,
    //                 };
    //             });
    //         } else {

    //             items = order.items.map((item) => {
    //                 const pricePerKg = Number(item.price);
    //                 const qty = item.quantity;
    //                 const unit = (item.unit ?? 'g').toLowerCase();

    //                 const total =
    //                     !item.inactive
    //                         ? unit === 'g'
    //                             ? pricePerKg * (qty / 1000)
    //                             : pricePerKg * qty
    //                         : 0;

    //                 return {
    //                     productId: item.product.id,
    //                     name: item.product?.name || '',
    //                     price: pricePerKg.toFixed(2),
    //                     quantity: qty,
    //                     unit,
    //                     total: total.toFixed(2),
    //                     inactive: item.inactive ?? false,
    //                 };
    //             });
    //         }


    //         const totalQuantityInGrams = items.reduce((sum, item) => {
    //             if (item.inactive) return sum;
    //             if (item.unit === 'kg') {
    //                 return sum + item.quantity * 1000;
    //             } else {
    //                 return sum + item.quantity;
    //             }
    //         }, 0);

    //         const totalQuantity =
    //             totalQuantityInGrams >= 1000
    //                 ? `${totalQuantityInGrams / 1000} kg`
    //                 : `${totalQuantityInGrams} g`;


    //         const totalAmount = items.reduce((sum, item) => sum + Number(item.total), 0);
    //         const grandTotal = totalAmount - Number(order.discountAmount ?? 0);

    //         return {
    //             orderId: order.id,
    //             billNumber: order.billNumber ?? `BILL-${String(order.id).padStart(5, '0')}`,
    //             customerName: order.name,
    //             phoneNumber: order.phoneNumber,
    //             paymentMethod: order.paymentMethod ?? null,
    //             totalQuantity,
    //             totalAmount: totalAmount.toFixed(2),
    //             discountAmount: Number(order.discountAmount).toFixed(2),
    //             grandTotal: grandTotal.toFixed(2),
    //             paidAmount: Number(order.paidAmount ?? 0).toFixed(2),
    //             amountToBePaid: (grandTotal - Number(order.paidAmount ?? 0)).toFixed(2),
    //             earnedPoints: order.earnedPoints ?? 0,
    //             pointsRedeemed: order.pointsRedeemed ?? 0,
    //             pointsRedeemedValue: order.pointsRedeemedValue ?? 0,
    //             previousPoints: order.previousPoints ?? 0,
    //             totalPointsAfterOrder: order.customer?.earnedPoints ?? 0,
    //             homeDelivery: order.homeDelivery ?? false,
    //             createdAt: order.createdAt,
    //             payments:
    //                 order.payments && order.payments.length > 0
    //                     ? order.payments.map((payment) => ({
    //                         method: payment.method,
    //                         amount: Number(payment.amount).toFixed(2),
    //                     }))
    //                     : [],
    //             items,
    //         };
    //     });

    //     return {
    //         data,
    //         page,
    //         limit,
    //         totalItems: total,
    //         totalPages: Math.ceil(total / limit),
    //     };
    // }

    async getAllOrders(page = 1, limit = 10, category?: string | string[]) {
        const queryBuilder = this.orderRepo
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.items', 'item')
            .leftJoinAndSelect('item.product', 'product')
            .leftJoinAndSelect('product.category', 'category')
            .leftJoinAndSelect('order.user', 'user')
            .leftJoinAndSelect('order.billItems', 'billItem')
            .leftJoinAndSelect('order.payments', 'payment')
            .orderBy('order.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit);

        if (category) {
            const categoryArray = Array.isArray(category) ? category : [category];
            queryBuilder.andWhere('category.name IN (:...categoryArray)', { categoryArray });
        }

        const [orders, total] = await queryBuilder.getManyAndCount();

        const data = orders.map((order) => {
            let items;


            if (order.billItems?.length > 0) {
                items = order.items.map((item) => {
                    const billItem = order.billItems.find(
                        (b) => b.productId === item.product.id,
                    );

                    const qty = billItem ? billItem.quantity : item.quantity;
                    const price = billItem ? Number(billItem.price) : Number(item.price);
                    const unit = (item.unit ?? 'g').toLowerCase();

                    const total =
                        !item.inactive
                            ? unit === 'g'
                                ? price * (qty / 1000)
                                : price * qty
                            : 0;

                    return {
                        productId: item.product.id,
                        name: item.product?.name || '',
                        price: price.toFixed(2),
                        quantity: qty,
                        unit,
                        total: total.toFixed(2),
                        inactive: item.inactive ?? false,
                    };
                });
            } else {
                items = order.items.map((item) => {
                    const pricePerKg = Number(item.price);
                    const qty = item.quantity;
                    const unit = (item.unit ?? 'g').toLowerCase();

                    const total =
                        !item.inactive
                            ? unit === 'g'
                                ? pricePerKg * (qty / 1000)
                                : pricePerKg * qty
                            : 0;

                    return {
                        productId: item.product.id,
                        name: item.product?.name || '',
                        price: pricePerKg.toFixed(2),
                        quantity: qty,
                        unit,
                        total: total.toFixed(2),
                        inactive: item.inactive ?? false,
                    };
                });
            }


            const totalQuantityInGrams = items.reduce((sum, item) => {
                if (item.inactive) return sum;
                if (item.unit === 'kg') {
                    return sum + item.quantity * 1000;
                } else {
                    return sum + item.quantity;
                }
            }, 0);

            const totalQuantity =
                totalQuantityInGrams >= 1000
                    ? `${totalQuantityInGrams / 1000} kg`
                    : `${totalQuantityInGrams} g`;


            const totalAmount = items.reduce((sum, item) => sum + Number(item.total), 0);
            const grandTotal = totalAmount - Number(order.discountAmount ?? 0);

            return {
                orderId: order.id,
                billNumber: order.billNumber ?? `BILL-${String(order.id).padStart(5, '0')}`,
                customerName: order.name,
                phoneNumber: order.phoneNumber,
                paymentMethod: order.paymentMethod ?? null,
                totalQuantity,
                totalAmount: totalAmount.toFixed(2),
                discountAmount: Number(order.discountAmount).toFixed(2),
                grandTotal: grandTotal.toFixed(2),
                paidAmount: Number(order.paidAmount ?? 0).toFixed(2),
                amountToBePaid: (grandTotal - Number(order.paidAmount ?? 0)).toFixed(2),
                earnedPoints: order.earnedPoints ?? 0,
                pointsRedeemed: order.pointsRedeemed ?? 0,
                pointsRedeemedValue: order.pointsRedeemedValue ?? 0,
                previousPoints: order.previousPoints ?? 0,
                totalPointsAfterOrder: order.customer?.earnedPoints ?? 0,
                homeDelivery: order.homeDelivery ?? false,
                createdAt: order.createdAt,
                payments:
                    order.payments && order.payments.length > 0
                        ? order.payments.map((payment) => ({
                            method: payment.method,
                            amount: Number(payment.amount).toFixed(2),
                        }))
                        : [],
                items,
            };
        });

        return {
            data,
            page,
            limit,
            totalItems: total,
            totalPages: Math.ceil(total / limit),
        };
    }





    async bulkDeleteOrders(orderIds: number[]) {
        if (!orderIds || orderIds.length === 0) {
            throw new BadRequestException('No order IDs provided');
        }


        await this.orderItemRepo
            .createQueryBuilder()
            .delete()
            .where('orderId IN (:...orderIds)', { orderIds })
            .execute();


        const deleteResult = await this.orderRepo.delete(orderIds);

        return {
            deletedCount: deleteResult.affected || 0,
        };
    }


    async updateOrderPayment(orderId: number, additionalPaidAmount: number) {
        if (additionalPaidAmount <= 0) {
            throw new BadRequestException('Additional paid amount must be greater than 0.');
        }

        const order = await this.orderRepo.findOne({
            where: { id: orderId },
            relations: ['customer'],
        });

        if (!order) {
            throw new NotFoundException('Order not found.');
        }

        if (order.paymentMethod !== 'credit') {
            throw new BadRequestException('Only credit payment method can be updated.');
        }

        const newTotalPaid = Number(order.paidAmount ?? 0) + additionalPaidAmount;
        let excessAmount = 0;

        if (newTotalPaid > Number(order.grandTotal)) {
            excessAmount = newTotalPaid - Number(order.grandTotal);
        }

        order.paidAmount = Math.min(newTotalPaid, Number(order.grandTotal));
        order.amountToBePaid = Math.max(0, Number(order.grandTotal) - order.paidAmount);

        await this.orderRepo.save(order);


        const customerId = order.customer?.id;
        if (customerId) {
            const customer = await this.customerRepo.findOne({
                where: { id: customerId },
                relations: ['orders'],
            });

            if (customer) {
                const totalPendingAmount = customer.orders.reduce((sum, order) => {
                    return sum + Number(order.amountToBePaid || 0);
                }, 0);

                customer.totalPendingAmount = totalPendingAmount;
                await this.customerRepo.save(customer);
            }
        }

        return {
            orderId: order.id,
            billNumber: order.billNumber,
            paymentMethod: order.paymentMethod,
            totalAmount: order.totalAmount,
            grandTotal: order.grandTotal,
            paidAmount: order.paidAmount,
            amountToBePaid: order.amountToBePaid,
            excessAmount: excessAmount > 0 ? excessAmount : 0,
            updatedAt: order.updatedAt,
        };
    }



    async getOrdersByUserId(userId: number, page = 1, limit = 10) {
        const [orders, total] = await this.orderRepo.findAndCount({
            where: { user: { id: userId } },
            relations: [
                'items',
                'items.product',
                'user',
                'customer',
                'payments',
            ],
            order: { createdAt: 'DESC' },
            take: limit,
            skip: (page - 1) * limit,
        });

        const formattedOrders = orders.map(order => {
            const items = order.items.map(item => {
                const unit = (item as any).unit ?? 'kg';
                const pricePerKg = Number(item.price);
                const quantity = item.quantity;
                const total = unit === 'g'
                    ? pricePerKg * (quantity / 1000)
                    : pricePerKg * quantity;

                return {
                    productId: item.product.id,
                    name: item.product.name,
                    quantity,
                    unit,
                    price: Number(item.price).toFixed(2),
                    total: Number(total.toFixed(2)),
                };
            });

            const grandTotal = items.reduce((sum, item) => sum + item.total, 0);

            return {
                orderId: order.id,
                totalAmount: Number(order.totalAmount),
                grandTotal: Number(grandTotal.toFixed(2)),
                paidAmount: Number(order.paidAmount ?? 0).toFixed(2),
                amountToBePaid: Number(order.amountToBePaid ?? 0).toFixed(2),
                discountAmount: Number(order.discountAmount).toFixed(2),
                homeDelivery: order.homeDelivery ?? false,
                status: order.status,
                createdAt: order.createdAt,
                items,
                payments: (order.payments ?? []).map(payment => ({
                    method: payment.method,
                    amount: Number(payment.amount).toFixed(2),
                })),
            };
        });

        return {
            orders: formattedOrders,
            currentPage: page,
            limit,
            totalOrders: total,
            totalPages: Math.ceil(total / limit),
        };
    }


    async updateOrderItemStatus(
        userId: number,
        orderId: number,
        productId: number,
        isActive: boolean,
    ): Promise<any> {
        const order = await this.orderRepo.findOne({
            where: { id: orderId, user: { id: userId } },
            relations: ['items', 'items.product'],
        });

        if (!order) {
            throw new NotFoundException('Order not found');
        }

        if (order.status !== 'draft') {
            throw new BadRequestException('Cannot update items of a non-draft order');
        }

        const orderItem = order.items.find((i) => i.product.id === productId);

        if (!orderItem) {
            throw new NotFoundException('Product not found in this order');
        }


        if (isActive && !orderItem.inactive) {
            return { message: 'Product already active in order' };
        }
        if (!isActive && orderItem.inactive) {
            return { message: 'Product already inactive in order' };
        }


        orderItem.inactive = !isActive;
        await this.orderItemRepo.save(orderItem);

        return {
            message: `Product marked as ${isActive ? 'active' : 'inactive'} in order`,
        };
    }


}
