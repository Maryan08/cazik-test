import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionController } from './session.controller';
import { SessionService } from './session.service';
import { SessionEntity, SessionSchema } from './session.schema';
import { CommonModule } from '../common/common.module';
import { AdapterModule } from '../adapter/adapter.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: SessionEntity.name, schema: SessionSchema }]),
    CommonModule,
    AdapterModule,
  ],
  controllers: [SessionController],
  providers: [SessionService],
  exports: [SessionService],
})
export class SessionModule {}
