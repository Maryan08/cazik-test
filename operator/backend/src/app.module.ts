import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WalletModule } from './wallet/wallet.module';
import { PlayerModule } from './player/player.module';
import { TransactionModule } from './transaction/transaction.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/operator'),
    WalletModule,
    PlayerModule,
    TransactionModule,
    HealthModule,
  ],
})
export class AppModule {}