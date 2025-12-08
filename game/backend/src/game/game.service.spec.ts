import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { GameService } from './game.service';
import { RgsService } from '../common/rgs.service';

describe('GameService', () => {
  let service: GameService;
  let rgsService: jest.Mocked<RgsService>;

  const mockRgsService = {
    createSession: jest.fn(),
    bet: jest.fn(),
    win: jest.fn(),
    rollback: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GameService,
        {
          provide: RgsService,
          useValue: mockRgsService,
        },
      ],
    }).compile();

    service = module.get<GameService>(GameService);
    rgsService = module.get(RgsService);

    jest.clearAllMocks();
  });

  describe('initDiceGame', () => {
    it('should initialize a dice game session', async () => {
      mockRgsService.createSession.mockResolvedValue({
        sessionId: 'test-session',
        balance: 1000,
        currency: 'USD',
      });

      const result = await service.initDiceGame('test-token', 'demo');

      expect(result.sessionId).toBe('test-session');
      expect(result.balance).toBe(1000);
      expect(result.currency).toBe('USD');
      expect(result.availableBets).toEqual([10, 25, 50, 100]);
      expect(result.gameInfo.name).toBe('Dice');
      expect(result.gameInfo.rtp).toBe(96);
    });
  });

  describe('playDice', () => {
    beforeEach(async () => {
      mockRgsService.createSession.mockResolvedValue({
        sessionId: 'test-session',
        balance: 1000,
        currency: 'USD',
      });
      await service.initDiceGame('test-token', 'demo');
    });

    it('should process a winning bet', async () => {
      mockRgsService.bet.mockResolvedValue({
        balance: 990,
        transactionId: 'bet-tx-1',
      });
      mockRgsService.win.mockResolvedValue({
        balance: 1009,
        transactionId: 'win-tx-1',
      });

      const originalRandom = Math.random;
      jest.spyOn(global.Math, 'random').mockReturnValue(0.9);

      const result = await service.playDice('test-session', 10, 'high');

      expect(result.win).toBe(true);
      expect(result.winAmount).toBe(19);
      expect(mockRgsService.bet).toHaveBeenCalled();
      expect(mockRgsService.win).toHaveBeenCalled();

      global.Math.random = originalRandom;
    });

    it('should reject invalid session', async () => {
      await expect(
        service.playDice('invalid-session', 10, 'high'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject invalid bet amount', async () => {
      await expect(
        service.playDice('test-session', 15, 'high'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('playCoinFlip', () => {
    beforeEach(async () => {
      mockRgsService.createSession.mockResolvedValue({
        sessionId: 'test-session',
        balance: 1000,
        currency: 'USD',
      });
      await service.initCoinFlipGame('test-token', 'demo');
    });

    it('should process a coin flip game', async () => {
      mockRgsService.bet.mockResolvedValue({
        balance: 990,
        transactionId: 'bet-tx-1',
      });

      const result = await service.playCoinFlip('test-session', 10, 'heads');

      expect(result.result).toMatch(/^(heads|tails)$/);
      expect(mockRgsService.bet).toHaveBeenCalled();
    });
  });
});
