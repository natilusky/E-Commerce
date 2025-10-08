import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateCategoryDto } from '../category/dto/create-category.dto';
import { STATUS_CODES } from 'http';
import { InjectRepository } from '@nestjs/typeorm';
import { CategoryEntity } from './entity/category_entity';
import { Repository } from 'typeorm';
import { Product } from 'src/product/entity/product-entity';
import { DeleteCategoryDto } from './dto/delete-category.dto';

@Injectable()
export class CategoryService {
    constructor(
        @InjectRepository(CategoryEntity)
        private readonly categoryRepository: Repository<CategoryEntity>,

        @InjectRepository(Product)
        private productRepository: Repository<Product>,
    ) { }

    async createCategory(
        createCategoryDto: CreateCategoryDto,
        imagePath?: string,
    ): Promise<{
        statusCode: number;
        message: string;
        data: CategoryEntity;
    }> {
        const { name, description } = createCategoryDto;

        if (!name || typeof name !== 'string' || name.trim() === '') {
            throw new BadRequestException({
                statusCode: 400,
                message: 'Category name is required and must be a non-empty string.',
            });
        }

        const category = this.categoryRepository.create({
            name: name,
            description,
            Image: imagePath,
        });

        const savedCategory = await this.categoryRepository.save(category);

        return {
            statusCode: 201,
            message: 'Category created successfully',
            data: savedCategory,
        };
    }




    async findAll(
        page: number = 1,
        limit: number = 10,
        paginate: boolean | string = 'true',
    ): Promise<{ statusCode: number; message: string; data: CategoryEntity[]; total: number; totalPages?: number }> {

        paginate = paginate === 'true' || paginate === true;


        page = Math.max(1, Number(page));
        limit = Math.max(1, Number(limit));

        const findOptions: any = {
            relations: ['product'],
            order: {
                name: 'DESC',
            },
        };

        if (paginate) {
            findOptions.skip = (page - 1) * limit;
            findOptions.take = limit;
        }

        const [categories, total] =
            await this.categoryRepository.findAndCount(findOptions);

        const result = categories.map((category) => ({
            ...category,
            categoryCount: category.product?.length || 0,
        }));

        const response = {
            statusCode: 200,
            message: 'Categories retrieved successfully',
            data: result,
            total,
        };

        if (paginate) {
            response['totalPages'] = Math.ceil(total / limit);
        }

        return response;
    }

    async findOne(id: number): Promise<{ statusCode: number; message: string; data?: CategoryEntity }> {
        const category = await this.categoryRepository
            .createQueryBuilder('Category')
            .leftJoinAndSelect('Category.product', 'product')

            .where('Category.id = :id', { id })
            .getOne();

        if (!category) {
            throw new NotFoundException({ statusCode: 404, message: 'Category not found' });
        }

        return {
            statusCode: 200,
            message: 'Category retrieved successfully',
            data: category,
        };
    }


    async delete(
        id: number,
        deleteCategoryDto: DeleteCategoryDto,
    ): Promise<{ statusCode: number; message: string }> {
        const category = await this.categoryRepository.findOne({ where: { id } });

        if (!category) {
            throw new NotFoundException({ statusCode: 404, message: 'Category not found' });
        }

        await this.categoryRepository.delete(id);

        return {
            statusCode: 200,
            message: 'Category deleted successfully',
        };
    }
}
