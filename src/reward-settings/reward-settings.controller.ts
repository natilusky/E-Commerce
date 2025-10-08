import { Controller, Get, Patch, Body, Post } from '@nestjs/common';
import { RewardSettingsService } from './reward-settings.service';
import { UpdateRewardSettingsDto } from './dto/reward-settings.dto';
import { CreateRewardSettingsDto } from './dto/CreateRewardSettings.dto';

@Controller('api/reward-settings')
export class RewardSettingsController {
    constructor(private readonly rewardService: RewardSettingsService) { }

    @Post('create')
    createSettings(@Body() dto: CreateRewardSettingsDto) {
        return this.rewardService.createSettings(dto);
    }


    @Get()
    getSettings() {
        return this.rewardService.getSettings();
    }

    @Patch('update')
    updateSettings(@Body() dto: UpdateRewardSettingsDto) {
        return this.rewardService.updateSettings(dto);
    }
}

