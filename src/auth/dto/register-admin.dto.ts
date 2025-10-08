import { IsEmail, IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class RegisterAdminDto {
    @IsNotEmpty({ message: 'Email is required' })
    @IsEmail({}, { message: 'Invalid email format' })
    @Matches(/^[a-z0-9]+@gmail\.com$/, {
        message:
            'Email must be valid',
    })
    email: string;

    @IsNotEmpty({ message: 'Username is required' })
    @IsString({ message: 'Username must be a string' })
    username: string;

    @IsString({ message: 'Password must be a string' })
    @IsNotEmpty({ message: 'Password is required' })
    @MinLength(8, { message: 'Password must be at least 8 characters long' })
    @Matches(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
    @Matches(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
    @Matches(/[0-9]/, { message: 'Password must contain at least one number' })
    @Matches(/[\W]/, { message: 'Password must contain at least one special character' })
    password: string;

    // @Matches(/^\d{10}$/, { message: 'Phone number must be exactly 10 digits' })
    @IsNotEmpty({ message: 'Phone number is required' })
    phoneNumber: string;
}
