
import { Controller, Post, UseInterceptors, UploadedFile, Body, Get, Query, Param, Delete } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CategoryService } from './category.service';
import { DeleteCategoryDto } from './dto/delete-category.dto';

@Controller('api/category')
export class CategoryController {
    constructor(private readonly categoryService: CategoryService) { }

    @Post('create')
    @UseInterceptors(
        FileInterceptor('image', {
            storage: diskStorage({
                destination: './uploads/category',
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
        @Body() createCategoryDto: CreateCategoryDto,
        @UploadedFile() file: Express.Multer.File,
    ) {
        const imagePath = file ? `/uploads/category/${file.filename}` : undefined;

        return this.categoryService.createCategory(createCategoryDto, imagePath);
    }


    @Get()
    async findAll(
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 10,
        @Query('paginate') paginate: boolean | string = 'true',
    ) {
        return this.categoryService.findAll(page, limit, paginate);
    }


    @Get(':id')
    async findOne(@Param('id') id: string) {
        return await this.categoryService.findOne(+id);
    }

    @Delete(':id')
    async delete(
        @Param('id') id: number,
        @Body() deleteCategoryDto: DeleteCategoryDto
    ) {
        return this.categoryService.delete(+id, deleteCategoryDto);
    }





}
