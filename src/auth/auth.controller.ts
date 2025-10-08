
import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { RegisterStaffDto } from './dto/register-staff.dto';
import { LoginDto } from './dto/login.dto';

@Controller('api/auth')
export class AuthController {
    constructor(private authService: AuthService) { }

    @Post('register/admin')
    registerAdmin(@Body() dto: RegisterAdminDto) {
        return this.authService.registerAdmin(dto);
    }

    @Post('register/staff')
    registerStaff(@Body() dto: RegisterStaffDto) {
        return this.authService.registerStaff(dto);
    }


    @Post('login')
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }

}
