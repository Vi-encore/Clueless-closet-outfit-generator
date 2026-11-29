import { Module } from '@nestjs/common';
import { OutfitsModule } from '../outfits/outfits.module.js';
import { DiaryController } from './diary.controller.js';
import { DiaryService } from './diary.service.js';

@Module({
  imports: [OutfitsModule],
  controllers: [DiaryController],
  providers: [DiaryService],
})
export class DiaryModule {}
