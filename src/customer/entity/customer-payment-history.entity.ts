
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Customer } from './customer.entity';
import { Order } from 'src/order/entity/order.entity';

@Entity()
export class CustomerPaymentHistory {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => Customer, customer => customer.pointHistory, { onDelete: 'CASCADE' })
    customer: Customer;

    @ManyToOne(() => Order, { nullable: true, onDelete: 'SET NULL' })
    order: Order;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    paidAmount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    balanceRemaining: number;

    @CreateDateColumn()
    paidAt: Date;

    @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
    amountPaid: number;

}
