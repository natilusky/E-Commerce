import { Type } from "class-transformer";
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";
import { Quantity } from "../entity/product-entity";

export class UpdateProductDto {

    @IsOptional()
    @IsString()
    name: string;


    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    price: number;



    @IsOptional()

    @IsString({ each: true })
    image?: string;


    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    categoryId: number;

    // @IsOptional()
    // @IsEnum(Quantity)
    // quantity: Quantity;
}