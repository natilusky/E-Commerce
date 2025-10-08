import { Type } from "class-transformer";
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";
import { Quantity } from "../entity/product-entity";

export class CreateProductDto {
    @IsString()
    name: string;


    @IsNumber()
    @IsNotEmpty()
    @Type(() => Number)
    price: number;



    @IsOptional()

    @IsString({ each: true })
    image?: string;


    @IsNumber()
    @IsNotEmpty()
    @Type(() => Number)
    categoryId: number;

    @IsNotEmpty()
    @IsEnum(Quantity)
    quantity: Quantity;
}