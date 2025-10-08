import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Order } from "./order.entity";
import { Product } from "src/product/entity/product-entity";


@Entity()
export class BillItem {

    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    productId: number;


    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    price: number;


    @Column()
    quantity: number;


    @ManyToOne(() => Order, order => order.billItems, { onDelete: 'CASCADE' })
    order: Order;

    @ManyToOne(() => Product, (product) => product.billItems)
    product: Product;

}