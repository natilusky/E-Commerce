import { IsNotEmpty, IsNumber, Min } from "class-validator";

export class CreateRewardSettingsDto {
    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    pointValue: number;


    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    minRedeemablePoints: number;


    @IsNotEmpty()
    @IsNumber()
    @Min(1)
    expiryMonths: number;
}