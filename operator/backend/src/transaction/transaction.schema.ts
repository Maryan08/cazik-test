import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type TransactionDocument = Transaction & Document;

export enum TransactionType {
  BET = 'bet',
  WIN = 'win',
  ROLLBACK = 'rollback',
}

export enum TransactionStatus {
  COMPLETED = 'completed',
  ROLLED_BACK = 'rolled_back',
}

@Schema({ timestamps: true })
export class Transaction {
  @Prop({ required: true, unique: true })
  transactionId: string;

  @Prop({ required: true })
  playerId: string;

  @Prop({ required: true })
  sessionId: string;

  @Prop({ required: true })
  roundId: string;

  @Prop({ required: true, enum: TransactionType })
  type: TransactionType;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true })
  balanceBefore: number;

  @Prop({ required: true })
  balanceAfter: number;

  @Prop({ required: true, enum: TransactionStatus, default: TransactionStatus.COMPLETED })
  status: TransactionStatus;

  @Prop()
  originalTransactionId?: string;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);