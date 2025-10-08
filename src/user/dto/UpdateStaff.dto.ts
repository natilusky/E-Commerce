import { IsOptional, IsString, IsEmail, IsEnum } from 'class-validator';
import { UserCategory } from '../entity/user.entity';

export class UpdateStaffDto {
    @IsOptional()
    @IsString()
    username?: string;

    @IsOptional()
    @IsString()
    phoneNumber?: string;

    @IsOptional()
    @IsString()
    password?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsEnum(UserCategory)
    category?: UserCategory;
}
