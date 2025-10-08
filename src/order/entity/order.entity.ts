import { User } from "src/user/entity/user.entity";
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { OrderItem } from "./OrderItem.entity";
import { Customer } from "src/customer/entity/customer.entity";
import { BillItem } from "./billItem.entity";
import { PaymentMethod, PaymentMode } from "../dto/createOrder.dto";
import { BillPayment } from "./billPayment.entity";

@Entity()
export class Order {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User, (u) => u.orders, { onDelete: 'CASCADE' })
    user: User;

    // @OneToMany(() => OrderItem, (oi) => oi.order, { cascade: true })
    // items: OrderItem[];

    @Column({ nullable: true })
    paymentMethod: string;

    @Column('decimal', { precision: 10, scale: 2 })
    totalAmount: number;

    @Column('decimal', { precision: 10, scale: 2 })
    grandTotal: number;

    @Column()
    status: string;

    @CreateDateColumn()
    createdAt: Date;

    @Column({ nullable: true })
    name: string;

    @Column({ nullable: true })
    phoneNumber: string;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    paidAmount: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    amountToBePaid: number;

    @Column({ nullable: true, unique: true })
    billNumber: string;

    @UpdateDateColumn()
    updatedAt: Date;



    @ManyToOne(() => Customer, { eager: true, nullable: true })
    customer: Customer;

    // @ManyToOne(() => Customer, (customer) => customer.orders)
    // @JoinColumn({ name: 'customerId' }) // Optional, only if using custom column name
    // customer: Customer;

    // @Column({ nullable: true })
    // usePoints?: number;

    // @OneToMany(() => OrderItem, (item) => item.order)
    // items: OrderItem[];

    @OneToMany(() => OrderItem, (item) => item.order, { cascade: true, eager: true })
    items: OrderItem[];



    @OneToMany(() => BillItem, (bi) => bi.order, { cascade: true })
    billItems: BillItem[];


    @Column({ type: 'enum', enum: PaymentMethod, nullable: true })
    method: PaymentMethod;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    amount: number;

    @Column({ type: 'int', default: 0 })
    earnedPoints: number;

    @Column({ type: 'int', default: 0 })
    pointsRedeemed: number;

    @Column({ type: 'int', default: 0 })
    pointsRedeemedValue: number;

    @Column({ type: 'int', default: 0 })
    previousPoints: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
    discountAmount: number;


    @Column({ type: 'enum', enum: PaymentMode, nullable: true })
    paymentMode?: PaymentMode;



    @OneToMany(() => BillPayment, (bp) => bp.order, { cascade: true, eager: true })
    payments: BillPayment[];

    @Column({ default: false })
    homeDelivery: boolean;


}
