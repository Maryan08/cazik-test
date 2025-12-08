import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { TransactionService } from './transaction.service';
import { RgsTransaction } from './transaction.schema';
import { SessionService } from '../session/session.service';
import { AdapterService } from '../adapter/adapter.service';
import { RedisService } from '../common/redis.service';

describe('TransactionService', () => {
  let service: TransactionService;

  const mockTransactionModel = {
    create: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
  };

  const mockSessionService = {
    getSession: jest.fn(),
    updateSessionBalance: jest.fn(),
  };

  const mockAdapter = {
    bet: jest.fn(),
    win: jest.fn(),
    rollback: jest.fn(),
  };

  const mockAdapterService = {
    getAdapter: jest.fn().mockReturnValue(mockAdapter),
  };

  const mockRedisService = {
    getIdempotencyKey: jest.fn(),
    setIdempotencyKey: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionService,
        {
          provide: getModelToken(RgsTransaction.name),
          useValue: mockTransactionModel,
        },
        {
          provide: SessionService,
          useValue: mockSessionService,
        },
        {
          provide: AdapterService,
          useValue: mockAdapterService,
        },
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
      ],
    }).compile();

    service = module.get<TransactionService>(TransactionService);

    jest.clearAllMocks();
  });

  describe('bet', () => {
    it('should process bet transaction', async () => {
      mockRedisService.getIdempotencyKey.mockResolvedValue(null);
      mockSessionService.getSession.mockResolvedValue({
        sessionId: 'test-session',
        playerId: 'player-1',
        operatorCode: 'demo',
        balance: 1000,
        currency: 'USD',
      });
      mockAdapter.bet.mockResolvedValue({
        success: true,
        balance: 900,
        transactionId: 'op-tx-1',
      });
      mockTransactionModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      });

      const result = await service.bet('test-session', 100, 'round-1');

      expect(result.success).toBe(true);
      expect(result.balance).toBe(900);
      expect(mockTransactionModel.create).toHaveBeenCalled();
      expect(mockSessionService.updateSessionBalance).toHaveBeenCalledWith('test-session', 900);
    });

    it('should return cached response for idempotent request', async () => {
      mockRedisService.getIdempotencyKey.mockResolvedValue({
        success: true,
        balance: 900,
        transactionId: 'cached-tx',
      });

      const result = await service.bet('test-session', 100, 'round-1');

      expect(result.transactionId).toBe('cached-tx');
      expect(mockAdapter.bet).not.toHaveBeenCalled();
    });

    it('should throw exception when bet fails', async () => {
      mockRedisService.getIdempotencyKey.mockResolvedValue(null);
      mockSessionService.getSession.mockResolvedValue({
        sessionId: 'test-session',
        operatorCode: 'demo',
      });
      mockAdapter.bet.mockResolvedValue({
        success: false,
        error: 'Insufficient balance',
      });
      mockTransactionModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      });

      await expect(service.bet('test-session', 100, 'round-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('win', () => {
    it('should process win transaction', async () => {
      mockRedisService.getIdempotencyKey.mockResolvedValue(null);
      mockSessionService.getSession.mockResolvedValue({
        sessionId: 'test-session',
        operatorCode: 'demo',
      });
      mockAdapter.win.mockResolvedValue({
        success: true,
        balance: 1190,
        transactionId: 'op-tx-2',
      });
      mockTransactionModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      });

      const result = await service.win('test-session', 190, 'round-1');

      expect(result.success).toBe(true);
      expect(result.balance).toBe(1190);
    });
  });

  describe('rollback', () => {
    it('should rollback transaction', async () => {
      mockRedisService.getIdempotencyKey.mockResolvedValue(null);
      mockSessionService.getSession.mockResolvedValue({
        sessionId: 'test-session',
        operatorCode: 'demo',
        balance: 900,
      });
      mockTransactionModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          transactionId: 'bet-tx-1',
          roundId: 'round-1',
          amount: 100,
          status: 'completed',
        }),
      });
      mockAdapter.rollback.mockResolvedValue({
        success: true,
        balance: 1000,
      });
      mockTransactionModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      });

      const result = await service.rollback('test-session', 'bet-tx-1');

      expect(result.success).toBe(true);
      expect(result.balance).toBe(1000);
    });

    it('should throw when original transaction not found', async () => {
      mockRedisService.getIdempotencyKey.mockResolvedValue(null);
      mockTransactionModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.rollback('test-session', 'invalid-tx'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
