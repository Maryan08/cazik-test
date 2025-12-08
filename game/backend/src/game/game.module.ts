import { Module } from '@nestjs/common';
import { GameController } from './game.controller';
import { GameService } from './game.service';
import { RgsService } from '../common/rgs.service';

@Module({
  controllers: [GameController],
  providers: [GameService, RgsService],
})
export class GameModule {}
