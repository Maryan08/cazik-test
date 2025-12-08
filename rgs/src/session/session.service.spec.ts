import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { SessionService } from './session.service';
import { SessionEntity } from './session.schema';
import { RedisService } from '../common/redis.service';
import { AdapterService } from '../adapter/adapter.service';

describe('SessionService', () => {
  let service: SessionService;
  let redisService: jest.Mocked<RedisService>;
  let adapterService: jest.Mocked<AdapterService>;

  const mockSessionModel = {
    create: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
  };

  const mockRedisService = {
    setSession: jest.fn(),
    getSession: jest.fn(),
    deleteSession: jest.fn(),
    extendSession: jest.fn(),
  };

  const mockAdapter = {
    authenticate: jest.fn(),
    bet: jest.fn(),
    win: jest.fn(),
    rollback: jest.fn(),
  };

  const mockAdapterService = {
    getAdapter: jest.fn().mockReturnValue(mockAdapter),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionService,
        {
          provide: getModelToken(SessionEntity.name),
          useValue: mockSessionModel,
        },
        {
          provide: RedisService,
          useValue: mockRedisService,
        },
        {
          provide: AdapterService,
          useValue: mockAdapterService,
        },
      ],
    }).compile();

    service = module.get<SessionService>(SessionService);
    redisService = module.get(RedisService);
    adapterService = module.get(AdapterService);

    jest.clearAllMocks();
  });

  describe('createSession', () => {
    it('should create session successfully', async () => {
      mockAdapter.authenticate.mockResolvedValue({
        success: true,
        userId: 'user-1',
        balance: 1000,
        currency: 'USD',
      });

      const result = await service.createSession('test-token', 'dice', 'demo');

      expect(result.sessionId).toBeDefined();
      expect(result.balance).toBe(1000);
      expect(result.currency).toBe('USD');
      expect(mockRedisService.setSession).toHaveBeenCalled();
      expect(mockSessionModel.create).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException on auth failure', async () => {
      mockAdapter.authenticate.mockResolvedValue({
        success: false,
        error: 'Invalid token',
      });

      await expect(
        service.createSession('invalid-token', 'dice', 'demo'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getSession', () => {
    it('should return session from Redis cache', async () => {
      mockRedisService.getSession.mockResolvedValue({
        sessionId: 'test-session',
        playerId: 'player-1',
        operatorCode: 'demo',
        balance: 1000,
        currency: 'USD',
      });

      const result = await service.getSession('test-session');

      expect(result.sessionId).toBe('test-session');
      expect(result.balance).toBe(1000);
      expect(mockRedisService.extendSession).toHaveBeenCalled();
    });

    it('should fallback to database when not in cache', async () => {
      mockRedisService.getSession.mockResolvedValue(null);
      mockSessionModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          sessionId: 'test-session',
          playerId: 'player-1',
          operatorCode: 'demo',
          balance: 1000,
          currency: 'USD',
          isActive: true,
          expiresAt: new Date(Date.now() + 1000000),
        }),
      });

      const result = await service.getSession('test-session');

      expect(result.sessionId).toBe('test-session');
      expect(mockRedisService.setSession).toHaveBeenCalled();
    });

    it('should throw BadRequestException for expired session', async () => {
      mockRedisService.getSession.mockResolvedValue(null);
      mockSessionModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          sessionId: 'test-session',
          isActive: true,
          expiresAt: new Date(Date.now() - 1000),
        }),
      });

      await expect(service.getSession('test-session')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for non-existent session', async () => {
      mockRedisService.getSession.mockResolvedValue(null);
      mockSessionModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getSession('invalid-session')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('updateSessionBalance', () => {
    it('should update balance in Redis and database', async () => {
      mockRedisService.getSession.mockResolvedValue({
        sessionId: 'test-session',
        playerId: 'player-1',
        operatorCode: 'demo',
        balance: 1000,
        currency: 'USD',
      });
      mockSessionModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      });

      await service.updateSessionBalance('test-session', 900);

      expect(mockRedisService.setSession).toHaveBeenCalled();
      expect(mockSessionModel.findOneAndUpdate).toHaveBeenCalledWith(
        { sessionId: 'test-session' },
        { balance: 900 },
      );
    });
  });
});
