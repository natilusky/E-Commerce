import { Product } from "src/product/entity/product-entity";
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";


export enum CategoryName {
    VEGITABLE = 'vegitable',
    FISH = 'fish',
}

@Entity()
export class CategoryEntity {


    @PrimaryGeneratedColumn()
    id: number;

    @Column({
        type: 'enum',
        enum: CategoryName,
        default: CategoryName.VEGITABLE,
    })
    name: CategoryName;

    @Column({
        type: 'text',
        nullable: true,
    })


    description: string;

    @Column({
        type: 'timestamp',
        default: () => 'CURRENT_TIMESTAMP',
    })
    createdAt: Date;

    @Column({ nullable: true })
    Image: string;


    @OneToMany(() => Product, (product) => product.category,)
    product: Product[];

}