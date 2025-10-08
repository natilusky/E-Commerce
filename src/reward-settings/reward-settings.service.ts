import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { RewardSettings } from './entity/reward-settings.entity';
import { Repository } from 'typeorm';
import { UpdateRewardSettingsDto } from './dto/reward-settings.dto';
import { CreateRewardSettingsDto } from './dto/CreateRewardSettings.dto';
import { CustomerPointHistory } from 'src/customer/entity/customer-point-history.entity';

@Injectable()
export class RewardSettingsService {
    constructor(
        @InjectRepository(RewardSettings)
        private readonly rewardSettingsRepo: Repository<RewardSettings>,

        @InjectRepository(CustomerPointHistory)
        private readonly customerPointHistoryRepo: Repository<CustomerPointHistory>,
    ) { }



    async createSettings(dto: CreateRewardSettingsDto): Promise<RewardSettings> {
        const existing = await this.rewardSettingsRepo.findOne({ where: {} });
        if (existing) {
            throw new Error('Reward settings already exist. Use PATCH to update.');
        }
        const settings = this.rewardSettingsRepo.create(dto);
        return await this.rewardSettingsRepo.save(settings);
    }

    async getSettings() {
        const setting = await this.rewardSettingsRepo.findOne({ where: { id: 1 } });
        if (!setting) {
            throw new NotFoundException('Reward settings not found');
        }
        return setting;
    }



    async updateSettings(dto: UpdateRewardSettingsDto): Promise<RewardSettings> {
        let settings = await this.rewardSettingsRepo.findOne({ where: { id: 1 } });

        if (!settings) {
            settings = this.rewardSettingsRepo.create({ ...dto });
            settings.id = 1;
        } else {
            settings.pointValue = dto.pointValue;
            settings.minRedeemablePoints = dto.minRedeemablePoints;
            settings.pointValidityMonths = dto.expiryMonths;
        }

        return await this.rewardSettingsRepo.save(settings);
    }
}

