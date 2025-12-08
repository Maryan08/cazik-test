import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Player, PlayerDocument } from './player.schema';

@Injectable()
export class PlayerService {
  constructor(
    @InjectModel(Player.name) private playerModel: Model<PlayerDocument>,
  ) {}

  async findById(id: string): Promise<PlayerDocument> {
    const player = await this.playerModel.findById(id).exec();
    if (!player) {
      throw new NotFoundException('Player not found');
    }
    return player;
  }

  async findByUsername(username: string): Promise<PlayerDocument | null> {
    return this.playerModel.findOne({ username }).exec();
  }

  async create(username: string, password: string): Promise<PlayerDocument> {
    const player = new this.playerModel({
      username,
      password,
      balance: 1000,
      currency: 'USD',
    });
    return player.save();
  }

  async updateBalance(playerId: string, newBalance: number): Promise<PlayerDocument> {
    const player = await this.playerModel
      .findByIdAndUpdate(playerId, { balance: newBalance }, { new: true })
      .exec();
    if (!player) {
      throw new NotFoundException('Player not found');
    }
    return player;
  }

  async getBalance(playerId: string): Promise<{ balance: number; currency: string }> {
    const player = await this.findById(playerId);
    return { balance: player.balance, currency: player.currency };
  }
}