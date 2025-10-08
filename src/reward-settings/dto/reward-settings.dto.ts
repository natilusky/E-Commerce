import { IsNumber, Min } from 'class-validator';

export class UpdateRewardSettingsDto {
    @IsNumber()
    @Min(0)
    pointValue: number;

    @IsNumber()
    @Min(0)
    minRedeemablePoints: number;

    @IsNumber()
    @Min(1)
    expiryMonths: number;
}
