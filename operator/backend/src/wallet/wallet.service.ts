import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { PlayerService } from '../player/player.service';
import { TransactionService } from '../transaction/transaction.service';
import { TransactionType } from '../transaction/transaction.schema';

interface Session {
  playerId: string;
  sessionId: string;
}

@Injectable()
export class WalletService {
  private sessions: Map<string, Session> = new Map();

  constructor(
    @InjectConnection() private connection: Connection,
    private playerService: PlayerService,
    private transactionService: TransactionService,
  ) {}

  setSession(sessionId: string, playerId: string): void {
    this.sessions.set(sessionId, { playerId, sessionId });
  }

  getSession(sessionId: string): Session | undefined {
    return this.sessions.get(sessionId);
  }

  async bet(
    sessionId: string,
    amount: number,
    transactionId: string,
    roundId: string,
  ): Promise<{ balance: number; transactionId: string }> {
    const existing = await this.transactionService.findByTransactionId(transactionId);
    if (existing) {
      const player = await this.playerService.findById(existing.playerId);
      return { balance: player.balance, transactionId: existing.transactionId };
    }

    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new BadRequestException('Invalid session');
    }

    const mongoSession = await this.connection.startSession();
    try {
      mongoSession.startTransaction();

      const player = await this.playerService.findById(session.playerId);
      if (player.balance < amount) {
        throw new BadRequestException('Insufficient balance');
      }

      const balanceBefore = player.balance;
      const balanceAfter = balanceBefore - amount;

      await this.playerService.updateBalance(session.playerId, balanceAfter);

      await this.transactionService.create({
        transactionId,
        playerId: session.playerId,
        sessionId,
        roundId,
        type: TransactionType.BET,
        amount,
        balanceBefore,
        balanceAfter,
      });

      await mongoSession.commitTransaction();

      return { balance: balanceAfter, transactionId };
    } catch (error) {
      await mongoSession.abortTransaction();
      throw error;
    } finally {
      mongoSession.endSession();
    }
  }

  async win(
    sessionId: string,
    amount: number,
    transactionId: string,
    roundId: string,
  ): Promise<{ balance: number; transactionId: string }> {
    const existing = await this.transactionService.findByTransactionId(transactionId);
    if (existing) {
      const player = await this.playerService.findById(existing.playerId);
      return { balance: player.balance, transactionId: existing.transactionId };
    }

    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new BadRequestException('Invalid session');
    }

    const mongoSession = await this.connection.startSession();
    try {
      mongoSession.startTransaction();

      const player = await this.playerService.findById(session.playerId);
      const balanceBefore = player.balance;
      const balanceAfter = balanceBefore + amount;

      await this.playerService.updateBalance(session.playerId, balanceAfter);

      await this.transactionService.create({
        transactionId,
        playerId: session.playerId,
        sessionId,
        roundId,
        type: TransactionType.WIN,
        amount,
        balanceBefore,
        balanceAfter,
      });

      await mongoSession.commitTransaction();

      return { balance: balanceAfter, transactionId };
    } catch (error) {
      await mongoSession.abortTransaction();
      throw error;
    } finally {
      mongoSession.endSession();
    }
  }

  async rollback(
    sessionId: string,
    transactionId: string,
    originalTransactionId: string,
  ): Promise<{ balance: number }> {
    const existingRollback = await this.transactionService.findByTransactionId(transactionId);
    if (existingRollback) {
      const player = await this.playerService.findById(existingRollback.playerId);
      return { balance: player.balance };
    }

    const originalTx = await this.transactionService.findByTransactionId(originalTransactionId);
    if (!originalTx) {
      throw new BadRequestException('Original transaction not found');
    }

    if (originalTx.status === 'rolled_back') {
      const player = await this.playerService.findById(originalTx.playerId);
      return { balance: player.balance };
    }

    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new BadRequestException('Invalid session');
    }

    const mongoSession = await this.connection.startSession();
    try {
      mongoSession.startTransaction();

      const player = await this.playerService.findById(session.playerId);
      const balanceBefore = player.balance;
      let balanceAfter = balanceBefore;

      if (originalTx.type === TransactionType.BET) {
        balanceAfter = balanceBefore + originalTx.amount;
      } else if (originalTx.type === TransactionType.WIN) {
        balanceAfter = balanceBefore - originalTx.amount;
      }

      await this.playerService.updateBalance(session.playerId, balanceAfter);

      await this.transactionService.create({
        transactionId,
        playerId: session.playerId,
        sessionId,
        roundId: originalTx.roundId,
        type: TransactionType.ROLLBACK,
        amount: originalTx.amount,
        balanceBefore,
        balanceAfter,
        originalTransactionId,
      });

      await this.transactionService.markAsRolledBack(originalTransactionId);

      await mongoSession.commitTransaction();

      return { balance: balanceAfter };
    } catch (error) {
      await mongoSession.abortTransaction();
      throw error;
    } finally {
      mongoSession.endSession();
    }
  }
}