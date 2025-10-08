import { IsNumber, Min } from 'class-validator';

export class UpdatePendingAmountDto {
    @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Amount must be a valid number with up to 2 decimal places' })
    @Min(0.01, { message: 'Amount must be greater than 0' })
    totalPendingAmount: number;
}

