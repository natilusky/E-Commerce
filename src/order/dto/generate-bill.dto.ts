// import { IsNotEmpty, IsString, IsEnum, IsNumber, IsOptional, ValidateIf, IsArray, ValidateNested, Min } from 'class-validator';
// import { PaymentMethod, PaymentMode } from './createOrder.dto';
// import { Type } from 'class-transformer';


// class BillItem {
//     @IsNumber()
//     productId: number;

//     @IsNumber()
//     @Min(0, { message: 'Price cannot be less than 0' })
//     price: number;

//     @IsNumber()
//     @IsOptional()
//     @Min(1, { message: 'Quantity must be at least 1' })
//     quantity: number;
// }

// export class GenerateBillDto {
//     @ValidateIf((o) => o.paymentMethod === PaymentMethod.CREDIT)
//     @IsString()
//     @IsNotEmpty({ message: 'Name is required for credit payment' })
//     name: string;

//     @ValidateIf((o) => o.paymentMethod === PaymentMethod.CREDIT)
//     @IsString()
//     @IsNotEmpty({ message: 'Phone number is required for credit payment' })
//     phoneNumber: string;

//     @IsEnum(PaymentMethod)
//     paymentMethod: PaymentMethod;

//     @ValidateIf((o) => !o.items || o.items.length === 0)
//     @IsNumber()
//     @IsNotEmpty({ message: 'paidAmount is required if items are not provided' })
//     paidAmount: number;

//     @IsNumber()
//     @IsOptional()
//     usePoints?: number;

//     @ValidateIf((o) => o.paymentMethod === PaymentMethod.CREDIT)
//     @IsEnum(PaymentMode, { message: 'paymentMode must be cash or upi' })
//     @IsNotEmpty({ message: 'paymentMode is required' })
//     paymentMode?: PaymentMode;


//     @IsOptional()
//     @IsArray()
//     @ValidateNested({ each: true })
//     @Type(() => BillItem)
//     items?: BillItem[];
// }
import {
    IsNotEmpty,
    IsString,
    IsEnum,
    IsNumber,
    IsOptional,
    ValidateIf,
    IsArray,
    ValidateNested,
    Min,
    IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod, PaymentMode } from './createOrder.dto';
import { IsPaymentModeValidForCredit } from 'src/common/validators/IsPaymentModeValidForCredit';

class BillItem {
    @IsNumber()
    productId: number;

    @IsNumber()
    @Min(0, { message: 'Price cannot be less than 0' })
    price: number;

    @IsNumber()
    @IsOptional()
    @Min(1, { message: 'Quantity must be at least 1' })
    quantity: number;
}

// class PaymentDto {
//     @ValidateIf((obj, value) => !obj.homeDelivery)
//     @IsEnum(PaymentMethod, { message: 'Invalid payment method' })
//     method?: PaymentMethod;

//     @IsNumber()
//     @Min(0)
//     amount: number;


//     // homeDelivery?: boolean;
// }

// export class GenerateBillDto {
//     @ValidateIf((o) => o.paymentMethod === PaymentMethod.CREDIT)
//     @IsString()
//     @IsNotEmpty({ message: 'Name is required for credit payment' })
//     name: string;

//     @ValidateIf((o) => o.paymentMethod === PaymentMethod.CREDIT)
//     @IsString()
//     @IsNotEmpty({ message: 'Phone number is required for credit payment' })
//     phoneNumber: string;

//     @IsArray()
//     @ValidateNested({ each: true })
//     @Type(() => PaymentDto)
//     payments: PaymentDto[];

//     @ValidateIf((o) => !o.items || o.items.length === 0)
//     @IsNumber()
//     @IsNotEmpty({ message: 'paidAmount is required if items are not provided' })
//     paidAmount: number;

//     @IsNumber()
//     @IsOptional()
//     usePoints?: number;

//     @IsNumber()
//     @IsOptional()
//     @Min(0)
//     discount?: number;


//     @IsNumber()
//     @IsOptional()
//     @Min(0, { message: 'Discount amount cannot be negative' })
//     discountAmount?: number;


//     // @ValidateIf((o) => o.paymentMethod === PaymentMethod.CREDIT)
//     // @IsEnum(PaymentMode, { message: 'paymentMode must be cash or upi' })
//     // @IsNotEmpty({ message: 'paymentMode is required' })
//     // paymentMode?: PaymentMode;


//     @ValidateIf(o =>
//         o.paymentMethod === PaymentMethod.CREDIT && o.paidAmount > 0
//     )
//     @IsEnum(PaymentMode, { message: 'paymentMode must be cash or upi' })
//     @IsNotEmpty({ message: 'paymentMode is required when paidAmount > 0 for credit' })
//     paymentMode?: PaymentMode;


//     @IsOptional()
//     @IsArray()
//     @ValidateNested({ each: true })
//     @Type(() => BillItem)
//     items?: BillItem[];

//     @IsBoolean()
//     homeDelivery: boolean;
// }


class PaymentDto {
    @IsEnum(PaymentMethod, { message: 'Invalid payment method' })
    @IsOptional()
    method?: PaymentMethod;

    @IsNumber()
    @Min(0)
    amount: number;
}

export class GenerateBillDto {
    @ValidateIf(o => o.payments?.some(p => p.method === PaymentMethod.CREDIT))
    @IsString()
    @IsNotEmpty({ message: 'Name is required when payment method is credit' })
    name: string;


    @ValidateIf(o => o.payments?.some(p => p.method === PaymentMethod.CREDIT))
    @IsString()
    @IsNotEmpty({ message: 'Phone number is required when payment method is credit' })
    phoneNumber: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PaymentDto)
    payments: PaymentDto[];

    @ValidateIf((o) => !o.items || o.items.length === 0)
    @IsNumber()
    @IsNotEmpty({ message: 'paidAmount is required if items are not provided' })
    paidAmount: number;

    @IsNumber()
    @IsOptional()
    usePoints?: number;

    @IsNumber()
    @IsOptional()
    @Min(0)
    discount?: number;

    @IsNumber()
    @IsOptional()
    @Min(0, { message: 'Discount amount cannot be negative' })
    discountAmount?: number;

    @ValidateIf(o => {
        if (!o.payments || o.payments.length === 0) return false;

        const hasCreditWithAmount = o.payments.some(p => p.method === PaymentMethod.CREDIT && p.amount > 0);
        return hasCreditWithAmount && o.paidAmount > 0;
    })
    @IsEnum(PaymentMode, { message: 'paymentMode must be cash or upi' })
    @IsNotEmpty({ message: 'paymentMode is required when paidAmount > 0 for credit payments' })
    paymentMode?: PaymentMode;


    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BillItem)
    items?: BillItem[];

    @IsBoolean()
    homeDelivery: boolean;
}