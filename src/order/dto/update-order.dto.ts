
import { IsIn, IsInt, IsOptional, IsPositive, Min } from 'class-validator';

export class UpdateOrderDto {
    @IsInt()
    productId: number;

    @IsOptional()
    // @IsPositive()
    @Min(0)
    quantity?: number;

    @IsOptional()
    remove?: boolean;

    @IsOptional()
    @IsIn(['g', 'kg'])
    unit?: 'g' | 'kg';
}
