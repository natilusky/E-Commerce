
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Order } from './order.entity';
import { PaymentMethod } from '../dto/createOrder.dto';

@Entity()
export class BillPayment {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => Order, order => order.id, { onDelete: 'CASCADE' })
    order: Order;

    @Column({ type: 'enum', enum: PaymentMethod, nullable: true })
    method: PaymentMethod;


    @Column('decimal', { precision: 10, scale: 2 })
    amount: number;
}
