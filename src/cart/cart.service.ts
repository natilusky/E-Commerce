
import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { Cart } from './entity/cart.entity';
import { CartItem } from './entity/cart.item.entity';
import { Product } from 'src/product/entity/product-entity';
import { User } from 'src/user/entity/user.entity';
import { RemoveCartDto, } from './dto/remove-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';


@Injectable()
export class CartService {
    constructor(
        @InjectRepository(Cart)
        private cartRepo: Repository<Cart>,
        @InjectRepository(CartItem)
        private cartItemRepo: Repository<CartItem>,
        @InjectRepository(Product)
        private productRepo: Repository<Product>,
    ) { }



    // async addToCart(user: User, dto: AddToCartDto): Promise<any> {
    //     let cart = await this.cartRepo.findOne({
    //         where: { user: { id: user.id } },
    //         relations: ['items', 'items.product'],
    //     });

    //     if (!cart) {
    //         cart = this.cartRepo.create({ user, items: [] });
    //         await this.cartRepo.save(cart);
    //     }

    //     const product = await this.productRepo.findOne({
    //         where: { id: dto.productId },
    //     });

    //     if (!product) {
    //         throw new NotFoundException(`Product ID ${dto.productId} not found`);
    //     }

    //     const quantity = dto.quantity ?? 0;
    //     const unit = dto.unit ?? 'kg';

    //     let cartItem = await this.cartItemRepo.findOne({
    //         where: {
    //             cart: { id: cart.id },
    //             product: { id: product.id },
    //         },
    //         relations: ['cart', 'product'],
    //     });


    //     const newQuantityInGrams = unit === 'kg' ? quantity * 1000 : quantity;

    //     if (cartItem) {

    //         const existingInGrams = cartItem.unit === 'kg'
    //             ? cartItem.quantity * 1000
    //             : cartItem.quantity;

    //         const totalQuantityInGrams = existingInGrams + newQuantityInGrams;


    //         cartItem.quantity = totalQuantityInGrams;
    //         cartItem.unit = 'g';
    //         await this.cartItemRepo.save(cartItem);
    //     } else {

    //         cartItem = this.cartItemRepo.create({
    //             cart,
    //             product,
    //             quantity: newQuantityInGrams,
    //             unit: 'g',
    //         });
    //         await this.cartItemRepo.save(cartItem);
    //     }


    //     cart.items = await this.cartItemRepo.find({
    //         where: { cart: { id: cart.id } },
    //         relations: ['product'],
    //     });

    //     const itemsWithTotals = cart.items.map((item) => {
    //         const pricePerKg = Number(item.product.price);
    //         const quantityInKg = item.quantity / 1000;

    //         const totalAmount = pricePerKg * quantityInKg;

    //         return {
    //             id: item.id,
    //             product: {
    //                 id: item.product.id,
    //                 name: item.product.name,
    //                 price: item.product.price,
    //             },
    //             quantity: item.quantity,
    //             unit: 'g',
    //             totalAmount: Number(totalAmount.toFixed(2)),
    //         };
    //     });


    //     const grandTotal = itemsWithTotals.reduce((sum, item) => sum + item.totalAmount, 0);

    //     return {
    //         message: 'Cart updated successfully',
    //         cart: {
    //             id: cart.id,
    //             items: itemsWithTotals,
    //             grandTotal: Number(grandTotal.toFixed(2)),
    //             createdAt: cart.createdAt,
    //         },
    //     };
    // }







    // async removeFromCart(userId: number, productId: number, quantity?: number) {
    //     const cartItem = await this.cartItemRepo.findOne({
    //         where: {
    //             cart: { user: { id: userId } },
    //             product: { id: productId },
    //         },
    //         relations: ['product', 'cart', 'cart.user'],
    //     });

    //     if (!cartItem) {
    //         throw new NotFoundException('Product not found in your cart');
    //     }

    //     if (!quantity || quantity >= cartItem.quantity) {

    //         await this.cartItemRepo.remove(cartItem);
    //         return { message: 'Product removed from cart' };
    //     } else {

    //         cartItem.quantity -= quantity;
    //         return this.cartItemRepo.save(cartItem);
    //     }
    // }

    async addToCart(user: User, dto: AddToCartDto): Promise<any> {
        let cart = await this.cartRepo.findOne({
            where: { user: { id: user.id } },
            relations: ['items', 'items.product'],
        });

        if (!cart) {
            cart = this.cartRepo.create({ user, items: [] });
            await this.cartRepo.save(cart);
        }

        const product = await this.productRepo.findOne({
            where: { id: dto.productId },
        });

        if (!product) {
            throw new NotFoundException(`Product ID ${dto.productId} not found`);
        }

        const inputQuantity = dto.quantity ?? 0;
        const inputUnit = dto.unit?.toLowerCase() ?? 'kg';


        let quantityInGrams: number;
        if (inputUnit === 'kg') {
            quantityInGrams = inputQuantity * 1000;
        } else if (inputUnit === 'g') {
            quantityInGrams = inputQuantity;
        } else {
            throw new BadRequestException('Invalid unit. Must be "kg" or "g".');
        }


        let cartItem = await this.cartItemRepo.findOne({
            where: {
                cart: { id: cart.id },
                product: { id: product.id },
            },
            relations: ['cart', 'product'],
        });

        if (cartItem) {
            cartItem.quantity += quantityInGrams;
            cartItem.unit = 'g';
            await this.cartItemRepo.save(cartItem);
        } else {
            cartItem = this.cartItemRepo.create({
                cart,
                product,
                quantity: quantityInGrams,
                unit: 'g',
            });
            await this.cartItemRepo.save(cartItem);
        }


        cart.items = await this.cartItemRepo.find({
            where: { cart: { id: cart.id } },
            relations: ['product'],
        });

        const itemsWithTotals = cart.items.map((item) => {
            const pricePerKg = Number(item.product.price);
            const quantityInKg = item.quantity / 1000;


            const totalAmount = item.inactive ? 0 : pricePerKg * quantityInKg;

            return {
                id: item.id,
                product: {
                    id: item.product.id,
                    name: item.product.name,
                    price: item.product.price,
                    image: item.product.image,
                    quantity: item.product.quantity,
                },
                quantity: item.quantity,
                unit: 'g',
                inactive: item.inactive,
                totalAmount: Number(totalAmount.toFixed(2)),
            };
        });


        const grandTotal = itemsWithTotals.reduce(
            (sum, item) => sum + (item.inactive ? 0 : item.totalAmount),
            0,
        );



        return {
            message: 'Cart updated successfully',
            cart: {
                id: cart.id,
                items: itemsWithTotals,
                grandTotal: Number(grandTotal.toFixed(2)),
                createdAt: cart.createdAt,
            },
        };
    }


    async removeFromCart(user: User, dto: RemoveCartDto) {
        if (!dto.productId) {
            throw new BadRequestException('productId must be provided');
        }

        const cartItem = await this.cartItemRepo.findOne({
            where: {
                cart: { user: { id: user.id } },
                product: { id: dto.productId },
            },
            relations: ['cart', 'cart.user', 'product'],
        });

        if (!cartItem) {
            throw new NotFoundException('Product not found in your cart');
        }

        const quantityToRemove = dto.unit === 'kg'
            ? dto.quantity * 1000
            : dto.unit === 'g'
                ? dto.quantity
                : dto.quantity;

        if (!quantityToRemove || quantityToRemove >= cartItem.quantity) {
            await this.cartItemRepo.remove(cartItem);
            return { message: 'Product completely removed from cart' };
        } else {
            cartItem.quantity -= quantityToRemove;
            await this.cartItemRepo.save(cartItem);
            return { message: 'Product quantity reduced in cart' };
        }
    }


    // async deactivateCartItem(user: User, productId: number): Promise<any> {
    //     const cartItem = await this.cartItemRepo.findOne({
    //         where: {
    //             cart: { user: { id: user.id } },
    //             product: { id: productId },
    //         },
    //         relations: ['cart', 'product'],
    //     });

    //     if (!cartItem) {
    //         throw new NotFoundException('Product not found in your cart');
    //     }


    //     cartItem.inactive = true;
    //     await this.cartItemRepo.save(cartItem);

    //     return { message: 'Product marked as inactive in cart' };
    // }



    async updateCartItemStatus(
        user: User,
        productId: number,
        isActive: boolean,
    ): Promise<any> {
        const cartItem = await this.cartItemRepo.findOne({
            where: {
                cart: { user: { id: user.id } },
                product: { id: productId },
            },
            relations: ['cart', 'product'],
        });

        if (!cartItem) {
            throw new NotFoundException('Product not found in your cart');
        }

   
        if (isActive && !cartItem.inactive) {
            return { message: 'Product already active in cart' };
        }
        if (!isActive && cartItem.inactive) {
            return { message: 'Product already inactive in cart' };
        }

        
        cartItem.inactive = !isActive;
        await this.cartItemRepo.save(cartItem);

        return {
            message: `Product marked as ${isActive ? 'active' : 'inactive'} in cart`,
        };
    }






    async getCart(user: User) {
        const cart = await this.cartRepo.findOne({
            where: { user: { id: user.id } },
            relations: ['items', 'items.product', 'user'],
        });

        if (!cart || cart.items.length === 0) {
            return {
                statusCode: 200,
                message: 'Cart is empty. Please add items to cart.',
            };
        }

        const items = cart.items.map((item) => {
            const price = parseFloat(String(item.product.price));
            const totalAmount = item.inactive ? 0 : (price / 1000) * item.quantity;

            return {
                id: item.id,
                product: {
                    id: item.product.id,
                    name: item.product.name,
                    price: item.product.price,
                    image: item.product.image,
                    quantity: item.product.quantity,
                },
                quantity: item.quantity,
                unit: item.unit,
                inactive: item.inactive,
                totalAmount: Number(totalAmount.toFixed(2)),
            };
        });


        const grandTotal = items.reduce(
            (sum, item) => sum + (item.inactive ? 0 : item.totalAmount),
            0,
        );

        return {
            statusCode: 200,
            message: 'Cart fetched successfully.',
            cart: {
                id: cart.id,
                user: cart.user,
                items,
                createdAt: cart.createdAt,
                updatedAt: cart.updatedAt,
                grandTotal: Number(grandTotal.toFixed(2)),
            },
        };
    }




    async updateCartItem(user: User, dto: UpdateCartDto): Promise<any> {
        if (!dto.productId) {
            throw new BadRequestException('productId must be provided');
        }

        const cart = await this.cartRepo.findOne({
            where: { user: { id: user.id } },
            relations: ['items', 'items.product'],
        });

        if (!cart) {
            throw new NotFoundException('Cart not found');
        }

        const cartItem = await this.cartItemRepo.findOne({
            where: {
                cart: { id: cart.id },
                product: { id: dto.productId },
            },
            relations: ['product'],
        });

        if (!cartItem) {
            throw new NotFoundException('Product not found in cart');
        }


        const inputQuantity = dto.quantity ?? 0;
        const inputUnit = dto.unit?.toLowerCase() ?? 'kg';


        let quantityInGrams: number;
        if (inputUnit === 'kg') {
            quantityInGrams = inputQuantity * 1000;
        } else if (inputUnit === 'g') {
            quantityInGrams = inputQuantity;
        } else {
            throw new BadRequestException('Invalid unit. Must be "kg" or "g".');
        }


        cartItem.quantity = quantityInGrams;
        cartItem.unit = 'g';

        await this.cartItemRepo.save(cartItem);


        const updatedItems = await this.cartItemRepo.find({
            where: { cart: { id: cart.id } },
            relations: ['product'],
        });

        const itemsWithTotals = updatedItems.map((item) => {
            const pricePerKg = Number(item.product.price);
            const quantityInKg = item.quantity / 1000;
            const totalAmount = pricePerKg * quantityInKg;

            return {
                id: item.id,
                product: {
                    id: item.product.id,
                    name: item.product.name,
                    price: item.product.price,
                },
                quantity: item.quantity,
                unit: 'g',
                totalAmount: Number(totalAmount.toFixed(2)),
            };
        });

        const grandTotal = itemsWithTotals.reduce((sum, item) => sum + item.totalAmount, 0);

        return {
            message: 'Cart item updated successfully',
            cart: {
                id: cart.id,
                items: itemsWithTotals,
                grandTotal: Number(grandTotal.toFixed(2)),
            },
        };
    }



}
