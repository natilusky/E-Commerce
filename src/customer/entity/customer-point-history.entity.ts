import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
} from 'typeorm';
import { Customer } from './customer.entity';

@Entity()
export class CustomerPointHistory {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => Customer, customer => customer.pointHistory, { onDelete: 'CASCADE' })
    customer: Customer;

    @Column()
    points: number;

    @Column({ default: false })
    used: boolean;

    @Column({ nullable: true })
    orderId?: number; // If earned from an order

    @Column({ default: 'order' }) // or 'manual', 'refund', etc.
    source: string;

    @CreateDateColumn()
    earnedAt: Date;
}
