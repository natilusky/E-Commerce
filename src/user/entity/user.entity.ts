
import { Cart } from 'src/cart/entity/cart.entity';
import { CartItem } from 'src/cart/entity/cart.item.entity';
import { Order } from 'src/order/entity/order.entity';
import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';

export enum UserRole {
    ADMIN = 'admin',
    STAFF = 'staff',
}

export enum UserCategory {
    VEGETABLE_POS = 'vegetable_pos',
    VEGETABLE_BILLING = 'vegetable_billing',
    FISH_BILLING = 'fish_billing',
}

@Entity()
export class User {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    email: string;

    @Column()
    username: string;

    @Column()
    password: string;

    @Column({ type: 'varchar', nullable: true })
    phoneNumber: string;


    @Column({
        type: 'enum',
        enum: UserRole,
    })
    role: UserRole;

    @Column({
        type: 'enum',
        enum: UserCategory,
        nullable: true,
    })
    category: UserCategory | null;


    @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    createdAt: Date;

    @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    updatedAt: Date;

    @OneToMany(() => Cart, (cart) => cart.user)
    carts: Cart[];

    @OneToMany(() => Order, (order) => order.user)
    orders: Order[];






    // @OneToMany(() => CartItem, (cartItem) => cartItem.user)
    // cartItems: CartItem[];
}

