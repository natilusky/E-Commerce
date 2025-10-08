
import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../user/entity/user.entity';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { RegisterStaffDto } from './dto/register-staff.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private userRepository: Repository<User>,
        private jwtService: JwtService,
    ) { }

    async registerAdmin(dto: RegisterAdminDto) {
        const existing = await this.userRepository.findOne({
            where: { email: dto.email },
        });
        if (existing) throw new BadRequestException('Email already registered');

        const hashed = await bcrypt.hash(dto.password, 10);
        const user = this.userRepository.create({
            email: dto.email,
            username: dto.username,
            password: hashed,
            phoneNumber: dto.phoneNumber,
            role: UserRole.ADMIN,
            category: null,
        });

        const savedUser = await this.userRepository.save(user);


        const token = await this.getToken(savedUser);


        return {
            id: savedUser.id,
            email: savedUser.email,
            username: savedUser.username,
            phoneNumber: savedUser.phoneNumber,
            role: savedUser.role,
            category: savedUser.category,
            ...token,
        };
    }


    async registerStaff(dto: RegisterStaffDto) {
        const existing = await this.userRepository.findOne({
            where: { email: dto.email },
        });
        if (existing) throw new BadRequestException('Email already registered');

        const hashed = await bcrypt.hash(dto.password, 10);
        const user = this.userRepository.create({
            email: dto.email,
            username: dto.username,
            password: hashed,
            phoneNumber: dto.phoneNumber,
            role: UserRole.STAFF,
            category: dto.category,
        });

        const savedUser = await this.userRepository.save(user);


        const token = await this.getToken(savedUser);


        return {
            id: savedUser.id,
            email: savedUser.email,
            username: savedUser.username,
            phoneNumber: savedUser.phoneNumber,
            role: savedUser.role,
            category: savedUser.category,
            createdAt: savedUser.createdAt,
            ...token,
        };
    }





    async login(dto: LoginDto) {
        const { email, password } = dto;

        const user = await this.userRepository.findOne({
            where: { email },
        });

        if (!user) throw new UnauthorizedException('Invalid credentials');

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) throw new UnauthorizedException('Invalid credentials');

        const token = await this.getToken(user);

        return {
            id: user.id,
            email: user.email,
            username: user.username,
            phoneNumber: user.phoneNumber,
            password: user.password,
            role: user.role,
            category: user.category,
            ...token,
        };
    }



    private async getToken(user: User) {
        const payload = {
            sub: user.id,
            role: user.role,
            category: user.category,
        };
        return {
            access_token: await this.jwtService.signAsync(payload),
        };
    }
}
