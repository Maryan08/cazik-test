import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import {
  RgsTransaction,
  RgsTransactionDocument,
  RgsTransactionType,
  RgsTransactionStatus,
} from './transaction.schema';
import { SessionService } from '../session/session.service';
import { AdapterService } from '../adapter/adapter.service';
import { RedisService } from '../common/redis.service';

@Injectable()
export class TransactionService {
  constructor(
    @InjectModel(RgsTransaction.name) private transactionModel: Model<RgsTransactionDocument>,
    private sessionService: SessionService,
    private adapterService: AdapterService,
    private redisService: RedisService,
  ) {}

  async bet(
    sessionId: string,
    amount: number,
    roundId: string,
  ): Promise<{ success: boolean; balance: number; transactionId: string }> {
    const transactionId = `bet_${uuidv4()}`;

    const cachedResponse = await this.redisService.getIdempotencyKey<{
      success: boolean;
      balance: number;
      transactionId: string;
    }>(`${sessionId}:${roundId}:bet`);

    if (cachedResponse) {
      return cachedResponse;
    }

    const session = await this.sessionService.getSession(sessionId);
    const adapter = this.adapterService.getAdapter(session.operatorCode);

    await this.transactionModel.create({
      transactionId,
      sessionId,
      roundId,
      type: RgsTransactionType.BET,
      amount,
      status: RgsTransactionStatus.PENDING,
    });

    const result = await adapter.bet(session, amount, roundId, transactionId);

    if (result.success) {
      await this.transactionModel.findOneAndUpdate(
        { transactionId },
        {
          status: RgsTransactionStatus.COMPLETED,
          operatorTransactionId: result.transactionId,
          balanceAfter: result.balance,
        },
      ).exec();

      await this.sessionService.updateSessionBalance(sessionId, result.balance!);

      const response = {
        success: true,
        balance: result.balance!,
        transactionId,
      };

      await this.redisService.setIdempotencyKey(`${sessionId}:${roundId}:bet`, response);

      return response;
    } else {
      await this.transactionModel.findOneAndUpdate(
        { transactionId },
        {
          status: RgsTransactionStatus.FAILED,
          error: result.error,
        },
      ).exec();

      throw new BadRequestException(result.error || 'Bet failed');
    }
  }

  async win(
    sessionId: string,
    amount: number,
    roundId: string,
  ): Promise<{ success: boolean; balance: number; transactionId: string }> {
    const transactionId = `win_${uuidv4()}`;

    const cachedResponse = await this.redisService.getIdempotencyKey<{
      success: boolean;
      balance: number;
      transactionId: string;
    }>(`${sessionId}:${roundId}:win`);

    if (cachedResponse) {
      return cachedResponse;
    }

    const session = await this.sessionService.getSession(sessionId);
    const adapter = this.adapterService.getAdapter(session.operatorCode);

    await this.transactionModel.create({
      transactionId,
      sessionId,
      roundId,
      type: RgsTransactionType.WIN,
      amount,
      status: RgsTransactionStatus.PENDING,
    });

    const result = await adapter.win(session, amount, roundId, transactionId);

    if (result.success) {
      await this.transactionModel.findOneAndUpdate(
        { transactionId },
        {
          status: RgsTransactionStatus.COMPLETED,
          operatorTransactionId: result.transactionId,
          balanceAfter: result.balance,
        },
      ).exec();

      await this.sessionService.updateSessionBalance(sessionId, result.balance!);

      const response = {
        success: true,
        balance: result.balance!,
        transactionId,
      };

      await this.redisService.setIdempotencyKey(`${sessionId}:${roundId}:win`, response);

      return response;
    } else {
      await this.transactionModel.findOneAndUpdate(
        { transactionId },
        {
          status: RgsTransactionStatus.FAILED,
          error: result.error,
        },
      ).exec();

      throw new BadRequestException(result.error || 'Win failed');
    }
  }

  async rollback(
    sessionId: string,
    originalTransactionId: string,
  ): Promise<{ success: boolean; balance: number }> {
    const transactionId = `rollback_${uuidv4()}`;

    const cachedResponse = await this.redisService.getIdempotencyKey<{
      success: boolean;
      balance: number;
    }>(`${sessionId}:${originalTransactionId}:rollback`);

    if (cachedResponse) {
      return cachedResponse;
    }

    const session = await this.sessionService.getSession(sessionId);
    const adapter = this.adapterService.getAdapter(session.operatorCode);

    const originalTx = await this.transactionModel.findOne({ transactionId: originalTransactionId }).exec();
    if (!originalTx) {
      throw new BadRequestException('Original transaction not found');
    }

    if (originalTx.status === RgsTransactionStatus.ROLLED_BACK) {
      return { success: true, balance: session.balance };
    }

    await this.transactionModel.create({
      transactionId,
      sessionId,
      roundId: originalTx.roundId,
      type: RgsTransactionType.ROLLBACK,
      amount: originalTx.amount,
      status: RgsTransactionStatus.PENDING,
      originalTransactionId,
    });

    const result = await adapter.rollback(session, originalTransactionId, transactionId);

    if (result.success) {
      await this.transactionModel.findOneAndUpdate(
        { transactionId },
        {
          status: RgsTransactionStatus.COMPLETED,
          balanceAfter: result.balance,
        },
      ).exec();

      await this.transactionModel.findOneAndUpdate(
        { transactionId: originalTransactionId },
        { status: RgsTransactionStatus.ROLLED_BACK },
      ).exec();

      await this.sessionService.updateSessionBalance(sessionId, result.balance!);

      const response = { success: true, balance: result.balance! };
      await this.redisService.setIdempotencyKey(`${sessionId}:${originalTransactionId}:rollback`, response);

      return response;
    } else {
      await this.transactionModel.findOneAndUpdate(
        { transactionId },
        {
          status: RgsTransactionStatus.FAILED,
          error: result.error,
        },
      ).exec();

      throw new BadRequestException(result.error || 'Rollback failed');
    }
  }
}
