import { IsNotEmpty, IsString, IsEnum, IsNumber, IsOptional, IsBoolean } from 'class-validator';

export enum PaymentMethod {
    CASH = 'cash',
    CREDIT = 'credit',
    UPI = 'upi',
    // HOME_DELIVERY = 'home delivery'
}

export enum PaymentMode {
    CASH = 'cash',
    UPI = 'upi',
}


export class CreateOrderDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    phoneNumber: string;

    @IsEnum(PaymentMethod)
    @IsOptional()
    paymentMethod: PaymentMethod;

    @IsNumber()
    @IsNotEmpty()
    paidAmount: number;

    @IsOptional()
    @IsNumber()
    usePoints?: number;

    @IsBoolean()
    homeDelivery: boolean;
}
