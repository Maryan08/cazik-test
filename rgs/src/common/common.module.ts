import { Module, Global } from '@nestjs/common';
import { RedisService } from './redis.service';
import { LoggerService } from './logger.service';

@Global()
@Module({
  providers: [RedisService, LoggerService],
  exports: [RedisService, LoggerService],
})
export class CommonModule {}
