import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export class RemoveCartDto {

    // @IsOptional()
    // @IsInt()
    // cartItemId?: number;

    @IsOptional()
    @IsInt()
    productId?: number;

    @IsInt()
    @IsOptional()
    @Min(1)
    quantity: number;

    @IsOptional()
    @IsIn(['g', 'kg'])
    unit?: 'g' | 'kg';
}