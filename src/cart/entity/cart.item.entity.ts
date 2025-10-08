import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Cart } from './cart.entity';
import { Product } from 'src/product/entity/product-entity';
import { User } from 'src/user/entity/user.entity';


@Entity()
export class CartItem {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => Cart, (cart) => cart.items, { onDelete: 'CASCADE' })
    cart: Cart;

    @ManyToOne(() => Product, { eager: true })
    product: Product;

    @Column()
    quantity: number;

    // @ManyToOne(() => User, (user) => user.cartItems)
    // user: User;
    @Column({ type: 'enum', enum: ['g', 'kg'], default: 'kg' })
    unit: 'g' | 'kg';

    @Column({ default: false })
    inactive: boolean;


}
