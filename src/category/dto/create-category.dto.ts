import { IsEnum, IsNotEmpty, IsOptional } from "class-validator";
import { CategoryEnum } from "src/user/category-enum";
import { CategoryName } from "../entity/category_entity";

export class CreateCategoryDto {

    @IsNotEmpty()
    @IsEnum(CategoryName)
    name: CategoryName;

    @IsOptional()
    description?: string;

    // @IsNotEmpty()
    // Image: string;
}