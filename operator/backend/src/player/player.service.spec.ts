import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { PlayerService } from './player.service';
import { Player } from './player.schema';

describe('PlayerService', () => {
  let service: PlayerService;

  const mockPlayer = {
    _id: 'player-1',
    username: 'testuser',
    password: 'password123',
    balance: 1000,
    currency: 'USD',
    isActive: true,
  };

  const mockPlayerModel = {
    findById: jest.fn(),
    findOne: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    create: jest.fn(),
    constructor: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlayerService,
        {
          provide: getModelToken(Player.name),
          useValue: {
            ...mockPlayerModel,
            new: jest.fn().mockImplementation((data) => ({
              ...data,
              save: jest.fn().mockResolvedValue({ ...data, _id: 'new-player-id' }),
            })),
          },
        },
      ],
    }).compile();

    service = module.get<PlayerService>(PlayerService);

    jest.clearAllMocks();
  });

  describe('findById', () => {
    it('should return player when found', async () => {
      mockPlayerModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockPlayer),
      });

      const result = await service.findById('player-1');

      expect(result).toEqual(mockPlayer);
      expect(mockPlayerModel.findById).toHaveBeenCalledWith('player-1');
    });

    it('should throw NotFoundException when player not found', async () => {
      mockPlayerModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.findById('invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByUsername', () => {
    it('should return player when found', async () => {
      mockPlayerModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockPlayer),
      });

      const result = await service.findByUsername('testuser');

      expect(result).toEqual(mockPlayer);
    });

    it('should return null when player not found', async () => {
      mockPlayerModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      const result = await service.findByUsername('unknown');

      expect(result).toBeNull();
    });
  });

  describe('updateBalance', () => {
    it('should update player balance', async () => {
      const updatedPlayer = { ...mockPlayer, balance: 900 };
      mockPlayerModel.findByIdAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedPlayer),
      });

      const result = await service.updateBalance('player-1', 900);

      expect(result.balance).toBe(900);
      expect(mockPlayerModel.findByIdAndUpdate).toHaveBeenCalledWith(
        'player-1',
        { balance: 900 },
        { new: true },
      );
    });

    it('should throw NotFoundException when player not found', async () => {
      mockPlayerModel.findByIdAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.updateBalance('invalid-id', 900)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getBalance', () => {
    it('should return balance and currency', async () => {
      mockPlayerModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockPlayer),
      });

      const result = await service.getBalance('player-1');

      expect(result.balance).toBe(1000);
      expect(result.currency).toBe('USD');
    });
  });
});
