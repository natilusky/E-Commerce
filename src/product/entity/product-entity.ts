import { CategoryEntity } from "src/category/entity/category_entity";
import { BillItem } from "src/order/entity/billItem.entity";
import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

export enum Quantity {
    OneKG = '1KG',
}



@Entity()
export class Product {

    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;
    // description?: string;

    @Column({ type: 'numeric', precision: 10, scale: 2, nullable: true })
    price: number;

    @CreateDateColumn()
    createdAt: Date;


    @Column({ nullable: true })
    categoryId: number;

    @UpdateDateColumn()
    updatedAt: Date;


    @Column()
    image: string;

    @Column({
        type: 'enum',
        enum: Quantity,
        default: Quantity.OneKG,
    })
    quantity: Quantity;

    @ManyToOne(() => CategoryEntity, (category) => category.product)
    category: CategoryEntity;

    @OneToMany(() => BillItem, (billItem) => billItem.product)
    billItems: BillItem[];


}