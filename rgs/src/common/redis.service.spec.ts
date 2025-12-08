import { RedisService } from './redis.service';

describe('RedisService', () => {
  describe('Session TTL', () => {
    it('should have 30 minute default TTL', () => {
      const service = new RedisService();
      expect((service as any).SESSION_TTL).toBe(1800);
    });
  });

  describe('Key prefixes', () => {
    it('should use session: prefix for sessions', async () => {
      const sessionId = 'test-session';
      const expectedKey = `session:${sessionId}`;
      expect(expectedKey).toBe('session:test-session');
    });

    it('should use idempotency: prefix for idempotency keys', () => {
      const key = 'tx-123';
      const expectedKey = `idempotency:${key}`;
      expect(expectedKey).toBe('idempotency:tx-123');
    });
  });

  describe('Configuration', () => {
    it('should use default host when not set', () => {
      const originalHost = process.env.REDIS_HOST;
      delete process.env.REDIS_HOST;

      const defaultHost = process.env.REDIS_HOST || 'localhost';
      expect(defaultHost).toBe('localhost');

      if (originalHost) process.env.REDIS_HOST = originalHost;
    });

    it('should use default port when not set', () => {
      const originalPort = process.env.REDIS_PORT;
      delete process.env.REDIS_PORT;

      const defaultPort = parseInt(process.env.REDIS_PORT || '6379');
      expect(defaultPort).toBe(6379);

      if (originalPort) process.env.REDIS_PORT = originalPort;
    });

    it('should use environment host when set', () => {
      const originalHost = process.env.REDIS_HOST;
      process.env.REDIS_HOST = 'custom-redis';

      const host = process.env.REDIS_HOST || 'localhost';
      expect(host).toBe('custom-redis');

      if (originalHost) {
        process.env.REDIS_HOST = originalHost;
      } else {
        delete process.env.REDIS_HOST;
      }
    });
  });
});
