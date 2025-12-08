import { Injectable, Logger } from '@nestjs/common';

export interface TransactionLog {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  service: string;
  operation: string;
  sessionId?: string;
  transactionId?: string;
  roundId?: string;
  amount?: number;
  balance?: number;
  duration?: number;
  error?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class LoggerService {
  private readonly logger = new Logger('TransactionLogger');

  logTransaction(log: Omit<TransactionLog, 'timestamp'>): void {
    const fullLog: TransactionLog = {
      ...log,
      timestamp: new Date().toISOString(),
    };

    const message = this.formatLog(fullLog);

    switch (log.level) {
      case 'error':
        this.logger.error(message);
        break;
      case 'warn':
        this.logger.warn(message);
        break;
      default:
        this.logger.log(message);
    }
  }

  logBet(params: {
    sessionId: string;
    transactionId: string;
    roundId: string;
    amount: number;
    balance: number;
    duration: number;
  }): void {
    this.logTransaction({
      level: 'info',
      service: 'rgs',
      operation: 'bet',
      ...params,
    });
  }

  logWin(params: {
    sessionId: string;
    transactionId: string;
    roundId: string;
    amount: number;
    balance: number;
    duration: number;
  }): void {
    this.logTransaction({
      level: 'info',
      service: 'rgs',
      operation: 'win',
      ...params,
    });
  }

  logRollback(params: {
    sessionId: string;
    transactionId: string;
    originalTransactionId: string;
    balance: number;
    duration: number;
  }): void {
    this.logTransaction({
      level: 'warn',
      service: 'rgs',
      operation: 'rollback',
      ...params,
      metadata: {
        originalTransactionId: params.originalTransactionId,
      },
    });
  }

  logError(params: {
    operation: string;
    sessionId?: string;
    transactionId?: string;
    error: string;
  }): void {
    this.logTransaction({
      level: 'error',
      service: 'rgs',
      ...params,
    });
  }

  private formatLog(log: TransactionLog): string {
    const parts = [
      `[${log.operation.toUpperCase()}]`,
    ];

    if (log.sessionId) parts.push(`session=${log.sessionId.slice(0, 8)}`);
    if (log.transactionId) parts.push(`tx=${log.transactionId.slice(0, 12)}`);
    if (log.roundId) parts.push(`round=${log.roundId.slice(0, 8)}`);
    if (log.amount !== undefined) parts.push(`amount=${log.amount}`);
    if (log.balance !== undefined) parts.push(`balance=${log.balance}`);
    if (log.duration !== undefined) parts.push(`duration=${log.duration}ms`);
    if (log.error) parts.push(`error="${log.error}"`);

    return parts.join(' ');
  }
}
