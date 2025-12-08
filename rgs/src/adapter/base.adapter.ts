export interface AuthResult {
  success: boolean;
  userId?: string;
  balance?: number;
  currency?: string;
  error?: string;
}

export interface BetResult {
  success: boolean;
  balance?: number;
  transactionId?: string;
  error?: string;
}

export interface WinResult {
  success: boolean;
  balance?: number;
  transactionId?: string;
  error?: string;
}

export interface RollbackResult {
  success: boolean;
  balance?: number;
  error?: string;
}

export interface Session {
  sessionId: string;
  playerId: string;
  operatorCode: string;
  balance: number;
  currency: string;
}

export abstract class BaseAdapter {
  abstract authenticate(token: string): Promise<AuthResult>;
  abstract bet(session: Session, amount: number, roundId: string, transactionId: string): Promise<BetResult>;
  abstract win(session: Session, amount: number, roundId: string, transactionId: string): Promise<WinResult>;
  abstract rollback(session: Session, originalTransactionId: string, transactionId: string): Promise<RollbackResult>;
}
