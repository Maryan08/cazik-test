import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TransactionController } from './transaction.controller';
import { TransactionService } from './transaction.service';
import { RgsTransaction, RgsTransactionSchema } from './transaction.schema';
import { SessionModule } from '../session/session.module';
import { AdapterModule } from '../adapter/adapter.module';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: RgsTransaction.name, schema: RgsTransactionSchema }]),
    SessionModule,
    AdapterModule,
    CommonModule,
  ],
  controllers: [TransactionController],
  providers: [TransactionService],
  exports: [TransactionService],
})
export class TransactionModule {}
