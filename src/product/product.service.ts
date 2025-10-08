import { BadRequestException, Injectable } from '@nestjs/common';
import { Product } from './entity/product-entity';
import { CreateProductDto } from './dto/create-product.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { FindManyOptions, In, Like, Repository } from 'typeorm';
import { CategoryEntity, CategoryName } from 'src/category/entity/category_entity';
import { UpdateProductDto } from './dto/update-product.dto';



@Injectable()
export class ProductService {

    constructor(
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,

        @InjectRepository(CategoryEntity)
        private readonly categoryRepository: Repository<CategoryEntity>,
    ) { }


    async createProduct(createProductDto: CreateProductDto, imagePath: string,

    ): Promise<{ statusCode: number; message: string; data?: Product }> {

        const { name, price, categoryId, quantity } = createProductDto;

        console.log('Received DTO in Service:', createProductDto);


        const priceNum = parseFloat(Number(price).toFixed(2));
        const categoryIdNum = Number(categoryId);

        if (!name || typeof name !== 'string' || name.trim() === '') {
            throw new BadRequestException('Product name is required and must be a non-empty string.');
        }

        if (isNaN(priceNum) || priceNum <= 0) {
            throw new BadRequestException('Price must be a positive number.');
        }


        if (!categoryId || isNaN(categoryIdNum)) {
            throw new BadRequestException('Category ID is required and must be a number.');
        }


        const category = await this.categoryRepository.findOne({ where: { id: categoryIdNum } });
        if (!category) {
            return {
                statusCode: 404,
                message: `Category with ID ${categoryId} not found`,
            };
        }


        const existingProduct = await this.productRepository.findOne({
            where: { name: name.trim(), categoryId: category.id },
        });

        if (existingProduct) {
            return {
                statusCode: 409,
                message: `Product with name "${name.trim()}" already exists in the "${category.name}" category`,
            };
        }

        const product = this.productRepository.create({
            name: name,
            price: priceNum,
            image: imagePath,
            category,
            quantity
        });

        const savedProduct = await this.productRepository.save(product);

        return {
            statusCode: 201,
            message: 'Product created successfully!',
            data: savedProduct,
        };
    }



    // async findAll({
    //     page = 1,
    //     limit = 10,
    //     paginate = true,
    //     categoryId = null,
    //     search,
    // }: {
    //     page?: number;
    //     limit?: number;
    //     paginate?: boolean;
    //     categoryId?: number | null;
    //     search?: string;
    // } = {}): Promise<{ statusCode: number; message: string; data: Product[]; total?: number }> {

    //     const qb = this.productRepository
    //         .createQueryBuilder('product')
    //         .leftJoinAndSelect('product.category', 'category')
    //         .orderBy('product.createdAt', 'DESC');

    //     const findOptions: any = {
    //         relations: ['category'],

    //         where: {},
    //         order: {
    //             createdAt: 'DESC',
    //         },
    //     };


    //     if (paginate) {
    //         findOptions.skip = (page - 1) * limit;
    //         findOptions.take = limit;
    //     }




    //     if (categoryId !== null && categoryId !== undefined) {
    //         findOptions.where = { ...findOptions.where, category: { id: categoryId } };
    //     }


    //     if (search) {
    //         findOptions.where = {
    //             ...findOptions.where,
    //             name: Like(`%${search}%`)
    //         };
    //     }

    //     const [products, total] = await this.productRepository.findAndCount(findOptions);

    //     return {
    //         statusCode: 200,
    //         message: 'Products fetched successfully',
    //         data: products,
    //         ...(paginate && { total }),
    //     };
    // }



    async findAll({
        page = 1,
        limit = 10,
        paginate = true,
        categoryId = null,
        category,
        search,
    }: {
        page?: number;
        limit?: number;
        paginate?: boolean;
        categoryId?: number | null;
        category?: CategoryName[];
        search?: string;
    } = {}): Promise<{
        statusCode: number;
        message: string;
        data: Product[];
        total?: number;
    }> {
        const findOptions: FindManyOptions = {
            relations: ['category'],
            order: { createdAt: 'DESC' },
        };

        if (paginate) {
            findOptions.skip = (page - 1) * limit;
            findOptions.take = limit;
        }

        const where: any = {};

        if (categoryId !== null && categoryId !== undefined) {
            where.category = { id: categoryId };
        }

        if (category && category.length > 0) {
            where.category = {
                ...(where.category || {}),
                name: Array.isArray(category) ? In(category) : category,
            };
        }

        if (search) {
            where.name = Like(`%${search}%`);
        }

        findOptions.where = where;

        const [products, total] = await this.productRepository.findAndCount(findOptions);

        return {
            statusCode: 200,
            message: 'Products fetched successfully',
            data: products,
            ...(paginate && {
                total, page,
                limit,
                totalPages: Math.ceil(total / limit),
            }),
        };
    }




    async findOne(id: number): Promise<{ statusCode: number; message: string; data?: Product }> {
        const product = await this.productRepository.findOne({
            where: { id },
            relations: ['category'],
            select: ['id', 'name', 'price', 'image', 'categoryId', 'quantity'],
        });

        if (!product) {
            return {
                statusCode: 404,
                message: `Product with ID ${id} not found`,
            };
        }

        return {
            statusCode: 200,
            message: 'Product fetched successfully',
            data: {
                ...product,

            },
        };
    }


    async updateProduct(
        id: number,
        updateProductDto: UpdateProductDto,
        image?: Express.Multer.File,
    ): Promise<{ statusCode: number; message: string; data?: Product }> {
        const response = await this.findOne(id);

        if (response.statusCode !== 200) {
            return { statusCode: response.statusCode, message: response.message };
        }

        const product = response.data!;

        if (!updateProductDto || Object.keys(updateProductDto).length === 0) {
            throw new BadRequestException('Fill at least one field to update');
        }


        if (image) {
            const baseUrl = '/uploads/product/';
            updateProductDto.image = `${baseUrl}${image.filename}`;
        }

        if (updateProductDto.price !== undefined) {
            updateProductDto.price = parseFloat(Number(updateProductDto.price).toFixed(2));
        }

        if (updateProductDto.categoryId) {
            const category = await this.categoryRepository.findOne({ where: { id: updateProductDto.categoryId } });
            if (!category) {
                return { statusCode: 404, message: 'Category not found' };
            }
            product.category = category;
        }

        Object.assign(product, updateProductDto);
        const updatedProduct = await this.productRepository.save(product);

        return { statusCode: 200, message: 'Product updated successfully', data: updatedProduct };
    }


    async delete(ids: number[]) {
        const result = await this.productRepository.delete(ids);
        if (result.affected === 0) {
            throw new Error('No Product were found to delete');
        }
        return { message: `${result.affected} Products deleted successfully` };
    }
}
