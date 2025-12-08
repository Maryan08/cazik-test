import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionModule } from './session/session.module';
import { TransactionModule } from './transaction/transaction.module';
import { AdapterModule } from './adapter/adapter.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/rgs'),
    SessionModule,
    TransactionModule,
    AdapterModule,
    HealthModule,
  ],
})
export class AppModule {}
