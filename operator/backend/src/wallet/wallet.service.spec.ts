import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { WalletService } from './wallet.service';
import { PlayerService } from '../player/player.service';
import { TransactionService } from '../transaction/transaction.service';

describe('WalletService', () => {
  let service: WalletService;
  let playerService: jest.Mocked<PlayerService>;
  let transactionService: jest.Mocked<TransactionService>;

  const mockConnection = {
    startSession: jest.fn().mockReturnValue({
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      abortTransaction: jest.fn(),
      endSession: jest.fn(),
    }),
  };

  const mockPlayerService = {
    findById: jest.fn(),
    updateBalance: jest.fn(),
  };

  const mockTransactionService = {
    findByTransactionId: jest.fn(),
    create: jest.fn(),
    markAsRolledBack: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WalletService,
        {
          provide: getConnectionToken(),
          useValue: mockConnection,
        },
        {
          provide: PlayerService,
          useValue: mockPlayerService,
        },
        {
          provide: TransactionService,
          useValue: mockTransactionService,
        },
      ],
    }).compile();

    service = module.get<WalletService>(WalletService);
    playerService = module.get(PlayerService);
    transactionService = module.get(TransactionService);

    jest.clearAllMocks();
  });

  describe('bet', () => {
    beforeEach(() => {
      service.setSession('test-session', 'player-1');
    });

    it('should process bet and deduct balance', async () => {
      mockTransactionService.findByTransactionId.mockResolvedValue(null);
      mockPlayerService.findById.mockResolvedValue({
        _id: 'player-1',
        balance: 1000,
      });

      const result = await service.bet('test-session', 100, 'tx-1', 'round-1');

      expect(result.balance).toBe(900);
      expect(result.transactionId).toBe('tx-1');
      expect(mockTransactionService.create).toHaveBeenCalled();
    });

    it('should return cached result for duplicate transaction', async () => {
      mockTransactionService.findByTransactionId.mockResolvedValue({
        transactionId: 'tx-1',
        playerId: 'player-1',
      });
      mockPlayerService.findById.mockResolvedValue({
        _id: 'player-1',
        balance: 900,
      });

      const result = await service.bet('test-session', 100, 'tx-1', 'round-1');

      expect(result.balance).toBe(900);
      expect(result.transactionId).toBe('tx-1');
      expect(mockTransactionService.create).not.toHaveBeenCalled();
    });

    it('should reject bet with insufficient balance', async () => {
      mockTransactionService.findByTransactionId.mockResolvedValue(null);
      mockPlayerService.findById.mockResolvedValue({
        _id: 'player-1',
        balance: 50,
      });

      await expect(
        service.bet('test-session', 100, 'tx-1', 'round-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject bet with invalid session', async () => {
      mockTransactionService.findByTransactionId.mockResolvedValue(null);

      await expect(
        service.bet('invalid-session', 100, 'tx-1', 'round-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('win', () => {
    beforeEach(() => {
      service.setSession('test-session', 'player-1');
    });

    it('should process win and add balance', async () => {
      mockTransactionService.findByTransactionId.mockResolvedValue(null);
      mockPlayerService.findById.mockResolvedValue({
        _id: 'player-1',
        balance: 900,
      });

      const result = await service.win('test-session', 190, 'tx-2', 'round-1');

      expect(result.balance).toBe(1090);
      expect(result.transactionId).toBe('tx-2');
      expect(mockTransactionService.create).toHaveBeenCalled();
    });

    it('should return cached result for duplicate win', async () => {
      mockTransactionService.findByTransactionId.mockResolvedValue({
        transactionId: 'tx-2',
        playerId: 'player-1',
      });
      mockPlayerService.findById.mockResolvedValue({
        _id: 'player-1',
        balance: 1090,
      });

      const result = await service.win('test-session', 190, 'tx-2', 'round-1');

      expect(result.balance).toBe(1090);
      expect(mockTransactionService.create).not.toHaveBeenCalled();
    });
  });

  describe('rollback', () => {
    beforeEach(() => {
      service.setSession('test-session', 'player-1');
    });

    it('should rollback bet and restore balance', async () => {
      mockTransactionService.findByTransactionId
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          transactionId: 'tx-1',
          type: 'bet',
          amount: 100,
          roundId: 'round-1',
          status: 'completed',
        });
      mockPlayerService.findById.mockResolvedValue({
        _id: 'player-1',
        balance: 900,
      });

      const result = await service.rollback('test-session', 'rollback-1', 'tx-1');

      expect(result.balance).toBe(1000);
      expect(mockTransactionService.markAsRolledBack).toHaveBeenCalledWith('tx-1');
    });

    it('should reject rollback for non-existent transaction', async () => {
      mockTransactionService.findByTransactionId.mockResolvedValue(null);

      await expect(
        service.rollback('test-session', 'rollback-1', 'tx-invalid'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
