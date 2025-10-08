import { IsArray, ArrayNotEmpty, IsInt } from 'class-validator';

export class BulkDeleteCustomerDto {
    @IsArray()
    @ArrayNotEmpty()
    @IsInt({ each: true })
    ids: number[];
}