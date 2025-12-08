import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private client: Redis;
  private readonly SESSION_TTL = 1800;

  constructor() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      retryStrategy: (times) => Math.min(times * 50, 2000),
    });

    this.client.on('error', (err) => {
      console.error('Redis error:', err);
    });
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  async setSession(sessionId: string, data: object): Promise<void> {
    await this.client.setex(
      `session:${sessionId}`,
      this.SESSION_TTL,
      JSON.stringify(data),
    );
  }

  async getSession<T>(sessionId: string): Promise<T | null> {
    const data = await this.client.get(`session:${sessionId}`);
    if (!data) return null;
    return JSON.parse(data) as T;
  }

  async deleteSession(sessionId: string): Promise<void> {
    await this.client.del(`session:${sessionId}`);
  }

  async extendSession(sessionId: string): Promise<void> {
    await this.client.expire(`session:${sessionId}`, this.SESSION_TTL);
  }

  async setIdempotencyKey(key: string, response: object, ttl = 3600): Promise<boolean> {
    const result = await this.client.set(
      `idempotency:${key}`,
      JSON.stringify(response),
      'EX',
      ttl,
      'NX',
    );
    return result === 'OK';
  }

  async getIdempotencyKey<T>(key: string): Promise<T | null> {
    const data = await this.client.get(`idempotency:${key}`);
    if (!data) return null;
    return JSON.parse(data) as T;
  }
}
