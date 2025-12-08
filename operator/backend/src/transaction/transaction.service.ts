import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Transaction,
  TransactionDocument,
  TransactionType,
  TransactionStatus,
} from './transaction.schema';

@Injectable()
export class TransactionService {
  constructor(
    @InjectModel(Transaction.name) private transactionModel: Model<TransactionDocument>,
  ) {}

  async findByTransactionId(transactionId: string): Promise<TransactionDocument | null> {
    return this.transactionModel.findOne({ transactionId }).exec();
  }

  async create(data: {
    transactionId: string;
    playerId: string;
    sessionId: string;
    roundId: string;
    type: TransactionType;
    amount: number;
    balanceBefore: number;
    balanceAfter: number;
    originalTransactionId?: string;
  }): Promise<TransactionDocument> {
    const transaction = new this.transactionModel(data);
    return transaction.save();
  }

  async markAsRolledBack(transactionId: string): Promise<TransactionDocument | null> {
    return this.transactionModel
      .findOneAndUpdate(
        { transactionId },
        { status: TransactionStatus.ROLLED_BACK },
        { new: true },
      )
      .exec();
  }

  async findByRoundId(roundId: string): Promise<TransactionDocument[]> {
    return this.transactionModel.find({ roundId }).exec();
  }

  async findByPlayerId(playerId: string): Promise<TransactionDocument[]> {
    return this.transactionModel.find({ playerId }).sort({ createdAt: -1 }).exec();
  }
}