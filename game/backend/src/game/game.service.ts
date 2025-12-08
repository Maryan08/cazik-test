import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { randomInt } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { RgsService } from '../common/rgs.service';

export interface GameSession {
  sessionId: string;
  balance: number;
  currency: string;
}

@Injectable()
export class GameService {
  private readonly logger = new Logger(GameService.name);
  private sessions: Map<string, GameSession> = new Map();

  private readonly DICE_MULTIPLIER = 1.9;
  private readonly COIN_FLIP_MULTIPLIER = 1.9;
  private readonly AVAILABLE_BETS = [10, 25, 50, 100];

  constructor(private readonly rgsService: RgsService) {}

  async initDiceGame(token: string, operator: string): Promise<{
    sessionId: string;
    balance: number;
    currency: string;
    availableBets: number[];
    gameInfo: { name: string; rtp: number };
  }> {
    const session = await this.rgsService.createSession(token, 'dice', operator);

    this.sessions.set(session.sessionId, {
      sessionId: session.sessionId,
      balance: session.balance,
      currency: session.currency,
    });

    return {
      sessionId: session.sessionId,
      balance: session.balance,
      currency: session.currency,
      availableBets: this.AVAILABLE_BETS,
      gameInfo: {
        name: 'Dice',
        rtp: 96,
      },
    };
  }

  async initCoinFlipGame(token: string, operator: string): Promise<{
    sessionId: string;
    balance: number;
    currency: string;
    availableBets: number[];
    gameInfo: { name: string; rtp: number };
  }> {
    const session = await this.rgsService.createSession(token, 'coinflip', operator);

    this.sessions.set(session.sessionId, {
      sessionId: session.sessionId,
      balance: session.balance,
      currency: session.currency,
    });

    return {
      sessionId: session.sessionId,
      balance: session.balance,
      currency: session.currency,
      availableBets: this.AVAILABLE_BETS,
      gameInfo: {
        name: 'Coin Flip',
        rtp: 96,
      },
    };
  }

  async playDice(
    sessionId: string,
    betAmount: number,
    choice: 'high' | 'low',
  ): Promise<{
    result: number;
    win: boolean;
    winAmount: number;
    balance: number;
    roundId: string;
  }> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new BadRequestException('Session not found');
    }

    if (!this.AVAILABLE_BETS.includes(betAmount)) {
      throw new BadRequestException('Invalid bet amount');
    }

    const roundId = uuidv4();

    let betTxId: string | null = null;
    try {
      const betResult = await this.rgsService.bet(sessionId, betAmount, roundId);
      betTxId = betResult.transactionId;
      session.balance = betResult.balance;

      const result = this.generateRandomNumber(1, 100);
      const isWin = (choice === 'high' && result > 50) || (choice === 'low' && result <= 50);
      let winAmount = 0;

      if (isWin) {
        winAmount = Math.floor(betAmount * this.DICE_MULTIPLIER);
        const winResult = await this.rgsService.win(sessionId, winAmount, roundId);
        session.balance = winResult.balance;
      }

      this.sessions.set(sessionId, session);

      return {
        result,
        win: isWin,
        winAmount,
        balance: session.balance,
        roundId,
      };
    } catch (error) {
      this.logger.error('Dice game error', error);
      if (betTxId) {
        try {
          const rollbackResult = await this.rgsService.rollback(sessionId, betTxId);
          session.balance = rollbackResult.balance;
          this.sessions.set(sessionId, session);
        } catch (rollbackError) {
          this.logger.error('Rollback failed', rollbackError);
        }
      }
      throw error;
    }
  }

  async playCoinFlip(
    sessionId: string,
    betAmount: number,
    choice: 'heads' | 'tails',
  ): Promise<{
    result: string;
    win: boolean;
    winAmount: number;
    balance: number;
    roundId: string;
  }> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new BadRequestException('Session not found');
    }

    if (!this.AVAILABLE_BETS.includes(betAmount)) {
      throw new BadRequestException('Invalid bet amount');
    }

    const roundId = uuidv4();

    let betTxId: string | null = null;
    try {
      const betResult = await this.rgsService.bet(sessionId, betAmount, roundId);
      betTxId = betResult.transactionId;
      session.balance = betResult.balance;

      const coinResult = this.generateRandomNumber(0, 1);
      const result = coinResult === 0 ? 'heads' : 'tails';
      const isWin = choice === result;
      let winAmount = 0;

      if (isWin) {
        winAmount = Math.floor(betAmount * this.COIN_FLIP_MULTIPLIER);
        const winResult = await this.rgsService.win(sessionId, winAmount, roundId);
        session.balance = winResult.balance;
      }

      this.sessions.set(sessionId, session);

      return {
        result,
        win: isWin,
        winAmount,
        balance: session.balance,
        roundId,
      };
    } catch (error) {
      this.logger.error('Coin flip game error', error);
      if (betTxId) {
        try {
          const rollbackResult = await this.rgsService.rollback(sessionId, betTxId);
          session.balance = rollbackResult.balance;
          this.sessions.set(sessionId, session);
        } catch (rollbackError) {
          this.logger.error('Rollback failed', rollbackError);
        }
      }
      throw error;
    }
  }

  getSession(sessionId: string): GameSession | undefined {
    return this.sessions.get(sessionId);
  }

  private generateRandomNumber(min: number, max: number): number {
    return randomInt(min, max + 1);
  }
}
