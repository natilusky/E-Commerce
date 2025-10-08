import { IsArray, ValidateNested, IsInt, Min, IsNotEmpty, IsNumber, IsOptional, IsIn } from 'class-validator';
import { Type } from 'class-transformer';



export class AddToCartDto {
    @IsNotEmpty()
    @IsNumber()
    productId: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    quantity?: number;

    @IsOptional()
    @IsIn(['g', 'kg'])
    unit?: 'g' | 'kg';


}
