import { IsIn, IsInt, IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateCartDto {

    // @IsOptional()
    // @IsInt()
    // cartItemId?: number;

    @IsOptional()
    @IsInt()
    productId?: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    quantity: number;

    @IsOptional()
    @IsIn(['g', 'kg'])
    unit?: 'g' | 'kg';
}