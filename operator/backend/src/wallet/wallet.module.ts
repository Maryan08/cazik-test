import { Module } from '@nestjs/common';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { PlayerModule } from '../player/player.module';
import { TransactionModule } from '../transaction/transaction.module';

@Module({
  imports: [PlayerModule, TransactionModule],
  controllers: [WalletController],
  providers: [WalletService],
  exports: [WalletService],
})
export class WalletModule {}