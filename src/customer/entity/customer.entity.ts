import { Order } from "src/order/entity/order.entity";
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { CustomerPointHistory } from "./customer-point-history.entity";


export enum CustomerType {
    INDIVIDUAL = 'individual',
    BUSINESS = 'business',
}

@Entity()
export class Customer {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column()
    phoneNumber: string;

    @Column({
        type: 'enum',
        enum: CustomerType,
        default: CustomerType.INDIVIDUAL,
    })
    type: CustomerType;

    @Column({ default: 0 })
    earnedPoints: number;

    @Column({ default: false })
    isDeleted: boolean;

    @OneToMany(() => Order, order => order.customer)
    orders: Order[];

    @OneToMany(() => CustomerPointHistory, history => history.customer)
    pointHistory: CustomerPointHistory[];

    @Column({ type: 'decimal', default: 0 })
    totalPendingAmount: number;


}
