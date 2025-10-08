import { Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Put, Req, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { UpdateStaffDto } from './dto/UpdateStaff.dto';
import { UserRole } from './entity/user.entity';


@Controller('api/user')
export class UserController {

    constructor(
        private userService: UserService
    ) { }


    @Get()
    async getAllStaff() {
        const staff = await this.userService.getAllStaff();
        return {
            statusCode: 200,
            message: 'Staff list fetched successfully.',
            data: staff.map((u) => ({
                id: u.id,
                email: u.email,
                username: u.username,
                phoneNumber: u.phoneNumber,
                role: u.role,
                category: u.category,
            })),
        };
    }


    @Get(':id')
    async getUserById(@Param('id', ParseIntPipe) id: number) {
        const user = await this.userService.getUserById(id);

        if (!user) {
            throw new NotFoundException(`User with ID ${id} not found.`);
        }

        return {
            statusCode: 200,
            message: 'User fetched successfully.',
            data: {
                id: user.id,
                email: user.email,
                username: user.username,
                phoneNumber: user.phoneNumber,
                role: user.role,
                category: user.category,
            },
        };
    }


    @Get('category/:category')
    async getUsersByCategory(@Param('category') category: string) {
        const users = await this.userService.getUsersByCategory(category);

        if (!users || users.length === 0) {
            throw new NotFoundException(`No users found in category "${category}".`);
        }

        return {
            statusCode: 200,
            message: 'Users fetched successfully.',
            data: users.map(u => ({
                id: u.id,
                email: u.email,
                username: u.username,
                phoneNumber: u.phoneNumber,
                role: u.role,
                category: u.category,
            })),
        };
    }


    @Put('staff/:id')
    async updateStaff(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateStaffDto,
    ) {
        return await this.userService.updateStaff(id, dto);
    }



    @Delete('delete')
    async bulkDeleteStaff(@Body('ids') ids: number[]) {
        return await this.userService.bulkDeleteStaff(ids);
    }



}
