import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { SessionEntity, SessionDocument } from './session.schema';
import { RedisService } from '../common/redis.service';
import { AdapterService } from '../adapter/adapter.service';
import { Session } from '../adapter/base.adapter';

@Injectable()
export class SessionService {
  constructor(
    @InjectModel(SessionEntity.name) private sessionModel: Model<SessionDocument>,
    private redisService: RedisService,
    private adapterService: AdapterService,
  ) {}

  async createSession(
    token: string,
    gameCode: string,
    operatorCode: string,
  ): Promise<{ sessionId: string; balance: number; currency: string }> {
    const adapter = this.adapterService.getAdapter(operatorCode);
    const authResult = await adapter.authenticate(token);

    if (!authResult.success) {
      throw new UnauthorizedException(authResult.error || 'Authentication failed');
    }

    const sessionId = uuidv4();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    const sessionData: Session = {
      sessionId,
      playerId: authResult.userId!,
      operatorCode,
      balance: authResult.balance!,
      currency: authResult.currency!,
    };

    await this.redisService.setSession(sessionId, sessionData);

    await this.sessionModel.create({
      sessionId,
      playerId: authResult.userId,
      gameCode,
      operatorCode,
      balance: authResult.balance,
      currency: authResult.currency,
      expiresAt,
    });

    return {
      sessionId,
      balance: authResult.balance!,
      currency: authResult.currency!,
    };
  }

  async getSession(sessionId: string): Promise<Session> {
    let session = await this.redisService.getSession<Session>(sessionId);

    if (!session) {
      const dbSession = await this.sessionModel.findOne({
        sessionId,
        isActive: true,
      }).exec();

      if (!dbSession) {
        throw new BadRequestException('Session not found or expired');
      }

      if (dbSession.expiresAt < new Date()) {
        await this.invalidateSession(sessionId);
        throw new BadRequestException('Session expired');
      }

      session = {
        sessionId: dbSession.sessionId,
        playerId: dbSession.playerId,
        operatorCode: dbSession.operatorCode,
        balance: dbSession.balance,
        currency: dbSession.currency,
      };

      await this.redisService.setSession(sessionId, session);
    }

    await this.redisService.extendSession(sessionId);
    return session;
  }

  async updateSessionBalance(sessionId: string, balance: number): Promise<void> {
    const session = await this.getSession(sessionId);
    session.balance = balance;

    await this.redisService.setSession(sessionId, session);
    await this.sessionModel.findOneAndUpdate(
      { sessionId },
      { balance },
    ).exec();
  }

  async invalidateSession(sessionId: string): Promise<void> {
    await this.redisService.deleteSession(sessionId);
    await this.sessionModel.findOneAndUpdate(
      { sessionId },
      { isActive: false },
    ).exec();
  }
}
