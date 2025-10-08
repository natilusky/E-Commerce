
import { IsEnum, IsNotEmpty, IsString, Matches } from 'class-validator';
import { CustomerType } from '../entity/customer.entity';

export class CreateCustomerDto {
    @IsNotEmpty()
    @IsString()
    name: string;

    @IsNotEmpty()
    @IsString()
    @Matches(/^[6-9]\d{9}$/, { message: 'Phone number must be a valid 10-digit number' })
    phoneNumber: string;


    @IsNotEmpty()
    @IsEnum(CustomerType)
    type: CustomerType;
}
