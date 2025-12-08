import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosError } from 'axios';

interface SessionResponse {
  sessionId: string;
  balance: number;
  currency: string;
}

interface TransactionResponse {
  success: boolean;
  balance: number;
  transactionId: string;
}

interface RollbackResponse {
  success: boolean;
  balance: number;
}

@Injectable()
export class RgsService {
  private readonly logger = new Logger(RgsService.name);
  private readonly rgsUrl: string;

  constructor() {
    this.rgsUrl = process.env.RGS_URL || 'http://localhost:3000';
  }

  async createSession(
    token: string,
    gameCode: string,
    operatorCode: string,
  ): Promise<SessionResponse> {
    try {
      const response = await axios.post<SessionResponse>(
        `${this.rgsUrl}/rgs/session/create`,
        { token, gameCode, operatorCode },
        { timeout: 10000 },
      );
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error('Failed to create session', axiosError.response?.data);
      throw error;
    }
  }

  async bet(
    sessionId: string,
    amount: number,
    roundId: string,
  ): Promise<TransactionResponse> {
    try {
      const response = await axios.post<TransactionResponse>(
        `${this.rgsUrl}/rgs/transaction/bet`,
        { sessionId, amount, roundId },
        { timeout: 10000 },
      );
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error('Bet transaction failed', axiosError.response?.data);
      throw error;
    }
  }

  async win(
    sessionId: string,
    amount: number,
    roundId: string,
  ): Promise<TransactionResponse> {
    try {
      const response = await axios.post<TransactionResponse>(
        `${this.rgsUrl}/rgs/transaction/win`,
        { sessionId, amount, roundId },
        { timeout: 10000 },
      );
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error('Win transaction failed', axiosError.response?.data);
      throw error;
    }
  }

  async rollback(
    sessionId: string,
    originalTransactionId: string,
  ): Promise<RollbackResponse> {
    try {
      const response = await axios.post<RollbackResponse>(
        `${this.rgsUrl}/rgs/transaction/rollback`,
        { sessionId, originalTransactionId },
        { timeout: 10000 },
      );
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error('Rollback failed', axiosError.response?.data);
      throw error;
    }
  }
}
