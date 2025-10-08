import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User, UserCategory, UserRole } from './entity/user.entity';
import { In, Repository } from 'typeorm';
import { UpdateStaffDto } from './dto/UpdateStaff.dto';
import * as bcrypt from 'bcrypt';


@Injectable()
export class UserService {

    constructor(
        @InjectRepository(User)
        private userRepository: Repository<User>,
    ) { }

    async getAllStaff() {
        return await this.userRepository.find({
            where: { role: UserRole.STAFF },
            order: { createdAt: 'DESC' },
        });
    }


    async getUserById(id: number): Promise<User | null> {
        return await this.userRepository.findOne({ where: { id } });
    }


    async getUsersByCategory(category: string): Promise<User[]> {
        return await this.userRepository.find({
            where: { category: category as UserCategory },
            order: { createdAt: 'DESC' },
        });
    }


    async updateStaff(id: number, dto: UpdateStaffDto) {
        const user = await this.userRepository.findOne({ where: { id } });

        if (!user) {
            throw new NotFoundException('Staff not found');
        }

        if (user.role !== UserRole.STAFF) {
            throw new BadRequestException('User is not a staff member');
        }


        if (dto.email && dto.email !== user.email) {
            const existingEmail = await this.userRepository.findOne({ where: { email: dto.email } });
            if (existingEmail) throw new BadRequestException('Email already in use');
            user.email = dto.email;
        }

        user.username = dto.username ?? user.username;
        user.phoneNumber = dto.phoneNumber ?? user.phoneNumber;
        user.category = dto.category ?? user.category;

        if (dto.password) {
            user.password = await bcrypt.hash(dto.password, 10);
        }

        const updatedUser = await this.userRepository.save(user);

        return {
            id: updatedUser.id,
            email: updatedUser.email,
            username: updatedUser.username,
            phoneNumber: updatedUser.phoneNumber,
            role: updatedUser.role,
            category: updatedUser.category,
            updatedAt: updatedUser.updatedAt,
        };
    }




    async bulkDeleteStaff(ids: number[]) {
        if (!ids || ids.length === 0) {
            throw new BadRequestException('No staff IDs provided for deletion');
        }

        const staffToDelete = await this.userRepository.findBy({
            id: In(ids),
            role: UserRole.STAFF,
        });

        if (staffToDelete.length === 0) {
            throw new NotFoundException('No matching staff found with given IDs and role');
        }

        const deleteResult = await this.userRepository.delete({
            id: In(ids),
            role: UserRole.STAFF,
        });

        return {
            message: `${deleteResult.affected} staff deleted successfully`,
            deletedCount: deleteResult.affected,
        };
    }



}
