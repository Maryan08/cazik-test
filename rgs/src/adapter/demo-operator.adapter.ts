import { Injectable, Logger } from '@nestjs/common';
import { createHmac } from 'crypto';
import axios, { AxiosError } from 'axios';
import {
  BaseAdapter,
  AuthResult,
  BetResult,
  WinResult,
  RollbackResult,
  Session,
} from './base.adapter';

@Injectable()
export class DemoOperatorAdapter extends BaseAdapter {
  private readonly logger = new Logger(DemoOperatorAdapter.name);
  private readonly operatorUrl: string;
  private readonly secretKey: string;
  private readonly maxRetries = 3;
  private readonly retryDelay = 1000;

  constructor() {
    super();
    this.operatorUrl = process.env.OPERATOR_URL || 'http://localhost:5555';
    this.secretKey = process.env.OPERATOR_SECRET || 'operator-secret-key';
  }

  private generateHmac(body: object): string {
    const bodyString = JSON.stringify(body);
    return createHmac('sha256', this.secretKey).update(bodyString).digest('hex');
  }

  private async request<T>(
    endpoint: string,
    body: object,
    retries = 0,
  ): Promise<T> {
    const signature = this.generateHmac(body);

    try {
      const response = await axios.post<T>(
        `${this.operatorUrl}${endpoint}`,
        body,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Signature': signature,
          },
          timeout: 10000,
        },
      );
      return response.data;
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(
        `Request to ${endpoint} failed: ${axiosError.message}`,
        axiosError.response?.data,
      );

      if (retries < this.maxRetries && this.shouldRetry(axiosError)) {
        this.logger.log(`Retrying request to ${endpoint} (${retries + 1}/${this.maxRetries})`);
        await this.delay(this.retryDelay * (retries + 1));
        return this.request<T>(endpoint, body, retries + 1);
      }

      throw error;
    }
  }

  private shouldRetry(error: AxiosError): boolean {
    if (!error.response) return true;
    const status = error.response.status;
    return status >= 500 || status === 408 || status === 429;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async authenticate(token: string): Promise<AuthResult> {
    try {
      const response = await this.request<{
        userId: string;
        balance: number;
        currency: string;
      }>('/api/wallet/authenticate', { token });

      return {
        success: true,
        userId: response.userId,
        balance: response.balance,
        currency: response.currency,
      };
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>;
      return {
        success: false,
        error: axiosError.response?.data?.message || 'Authentication failed',
      };
    }
  }

  async bet(
    session: Session,
    amount: number,
    roundId: string,
    transactionId: string,
  ): Promise<BetResult> {
    try {
      const response = await this.request<{
        balance: number;
        transactionId: string;
      }>('/api/wallet/bet', {
        sessionId: session.sessionId,
        amount,
        roundId,
        transactionId,
      });

      return {
        success: true,
        balance: response.balance,
        transactionId: response.transactionId,
      };
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>;
      return {
        success: false,
        error: axiosError.response?.data?.message || 'Bet failed',
      };
    }
  }

  async win(
    session: Session,
    amount: number,
    roundId: string,
    transactionId: string,
  ): Promise<WinResult> {
    try {
      const response = await this.request<{
        balance: number;
        transactionId: string;
      }>('/api/wallet/win', {
        sessionId: session.sessionId,
        amount,
        roundId,
        transactionId,
      });

      return {
        success: true,
        balance: response.balance,
        transactionId: response.transactionId,
      };
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>;
      return {
        success: false,
        error: axiosError.response?.data?.message || 'Win failed',
      };
    }
  }

  async rollback(
    session: Session,
    originalTransactionId: string,
    transactionId: string,
  ): Promise<RollbackResult> {
    try {
      const response = await this.request<{
        balance: number;
      }>('/api/wallet/rollback', {
        sessionId: session.sessionId,
        originalTransactionId,
        transactionId,
      });

      return {
        success: true,
        balance: response.balance,
      };
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>;
      return {
        success: false,
        error: axiosError.response?.data?.message || 'Rollback failed',
      };
    }
  }
}
