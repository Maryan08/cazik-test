import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type RgsTransactionDocument = RgsTransaction & Document;

export enum RgsTransactionType {
  BET = 'bet',
  WIN = 'win',
  ROLLBACK = 'rollback',
}

export enum RgsTransactionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  ROLLED_BACK = 'rolled_back',
}

@Schema({ timestamps: true })
export class RgsTransaction {
  @Prop({ required: true, unique: true })
  transactionId: string;

  @Prop({ required: true })
  sessionId: string;

  @Prop({ required: true })
  roundId: string;

  @Prop({ required: true, enum: RgsTransactionType })
  type: RgsTransactionType;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true, enum: RgsTransactionStatus, default: RgsTransactionStatus.PENDING })
  status: RgsTransactionStatus;

  @Prop()
  operatorTransactionId?: string;

  @Prop()
  originalTransactionId?: string;

  @Prop()
  balanceAfter?: number;

  @Prop()
  error?: string;
}

export const RgsTransactionSchema = SchemaFactory.createForClass(RgsTransaction);
