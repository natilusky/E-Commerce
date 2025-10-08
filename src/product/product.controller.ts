import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Post, Put, Query, UploadedFile, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FileFieldsInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductService } from './product.service';
import { Quantity } from './entity/product-entity';
import { UpdateProductDto } from './dto/update-product.dto';
import { CategoryName } from 'src/category/entity/category_entity';

@Controller('api/product')
export class ProductController {

    constructor(private readonly productService: ProductService) { }


    @Post('create')
    @UseInterceptors(
        FileInterceptor('image', {
            storage: diskStorage({
                destination: './uploads/product',
                filename: (req, file, cb) => {
                    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const ext = extname(file.originalname);
                    cb(null, `${unique}${ext}`);
                },
            }),
            limits: { fileSize: 10 * 1024 * 1024 },
        }),
    )
    async create(
        @Body() createProductDto: CreateProductDto,
        @UploadedFile() file: Express.Multer.File,
    ) {
        const imagePath = file ? `/uploads/product/${file.filename}` : '';
        console.log('Uploaded product image:', imagePath);

        return await this.productService.createProduct(createProductDto, imagePath);
    }


    // @Get()
    // async findAll(
    //     @Query('page') page: string = '1',
    //     @Query('limit') limit: string = '10',
    //     @Query('paginate') paginate: string = 'true',
    //     @Query('categoryId') categoryId?: string,
    //     @Query('search') search?: string,
    // ): Promise<{
    //     statusCode: number;
    //     message: string;
    //     data: {
    //         id: number;
    //         name: string;
    //         image: string;
    //         price: number;
    //         quantity: Quantity;
    //         category: {
    //             id: number;
    //             name: string;
    //             Image: string;
    //         };
    //     }[];
    //     total?: number;
    // }> {
    //     const pageNumber = parseInt(page, 10);
    //     const limitNumber = parseInt(limit, 10);
    //     const paginateBoolean = paginate === 'true';

    //     const categoryIdNumber = categoryId ? parseInt(categoryId, 10) : null;

    //     const products = await this.productService.findAll({
    //         page: pageNumber,
    //         limit: limitNumber,
    //         paginate: paginateBoolean,
    //         categoryId: categoryIdNumber,
    //         search,
    //     });

    //     return {
    //         statusCode: 200,
    //         message: 'Products fetched successfully',
    //         data: products.data.map((product) => ({
    //             id: product.id,
    //             name: product.name,
    //             image: product.image,
    //             price: product.price,
    //             quantity: product.quantity,
    //             category: {
    //                 id: product.category?.id,
    //                 name: product.category?.name,
    //                 Image: product.category?.Image,
    //             },
    //         })),
    //         ...(paginateBoolean && { total: products.total }),
    //     };
    // }



    @Get()
    async findAll(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
        @Query('paginate') paginate: string = 'true',
        @Query('categoryId') categoryId?: string,
        @Query('category') category?: CategoryName | CategoryName[],
        @Query('search') search?: string,
    ): Promise<{
        statusCode: number;
        message: string;
        data: {
            id: number;
            name: string;
            image: string;
            price: number;
            quantity: Quantity;
            category: {
                id: number;
                name: string;
                Image: string;
            };
        }[];
        total?: number;
    }> {
        const pageNumber = parseInt(page, 10);
        const limitNumber = parseInt(limit, 10);
        const paginateBoolean = paginate === 'true';
        const categoryIdNumber = categoryId ? parseInt(categoryId, 10) : null;


        const categoryArray = category
            ? Array.isArray(category)
                ? category
                : [category]
            : undefined;

        const products = await this.productService.findAll({
            page: pageNumber,
            limit: limitNumber,
            paginate: paginateBoolean,
            categoryId: categoryIdNumber,
            category: categoryArray,
            search,
        });

        return {
            statusCode: 200,
            message: 'Products fetched successfully',
            data: products.data.map((product) => ({
                id: product.id,
                name: product.name,
                image: product.image,
                price: product.price,
                quantity: product.quantity,
                category: {
                    id: product.category?.id,
                    name: product.category?.name,
                    Image: product.category?.Image,
                },
            })),
            ...(paginateBoolean && {
                total_products: products.total, page,
                limit,
                // totalPages: Math.ceil(total / limit),
            }),
        };
    }




    @Get(':id')
    async findOne(@Param('id') id: string) {
        const response = await this.productService.findOne(+id);

        if (response.statusCode !== 200 || !response.data) {
            throw new NotFoundException(response.message);
        }

        const baseUrl = '/uploads/products/';
        const product = response.data;

        return {
            statusCode: response.statusCode,
            message: response.message,
            data: {
                ...product,


            },
        };
    }


    @Put('update/:id')
    @UseInterceptors(
        FileFieldsInterceptor(
            [{ name: 'image', maxCount: 1 }],
            {
                storage: diskStorage({
                    destination: './uploads/product',
                    filename: (req, file, cb) => {
                        console.log('File received for update:', file.originalname);
                        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
                    },
                }),
                limits: { fileSize: 20 * 1024 * 1024 },
            }
        )
    )
    async update(
        @Param('id') id: string,
        @Body() updateProductDto: UpdateProductDto,
        @UploadedFiles() files: { image?: Express.Multer.File[] },
    ) {
        try {
            let image = files?.image?.length ? files.image[0] : undefined;

            const response = await this.productService.updateProduct(+id, updateProductDto, image);

            if (response.statusCode !== 200 || !response.data) {
                throw new NotFoundException(response.message);
            }

            return {
                statusCode: response.statusCode,
                message: response.message,
                data: {
                    ...response.data,
                    imageUrls: response.data.image ? response.data.image : '',
                },
            };
        } catch (error) {
            console.error('Product update error:', error);
            throw new BadRequestException(error.message || 'Failed to update product');
        }
    }

    @Delete()
    async deleteMany(@Body('ids') ids: number[]) {
        return this.productService.delete(ids);
    }

}
