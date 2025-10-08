import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RewardSettings } from '../reward-settings/entity/reward-settings.entity';
import { RewardSettingsService } from './reward-settings.service';
import { RewardSettingsController } from './reward-settings.controller';
import { CustomerPointHistory } from 'src/customer/entity/customer-point-history.entity';

@Module({
    imports: [TypeOrmModule.forFeature([RewardSettings, CustomerPointHistory])],
    providers: [RewardSettingsService],
    controllers: [RewardSettingsController],
    exports: [RewardSettingsService],
})
export class RewardSettingsModule { }

