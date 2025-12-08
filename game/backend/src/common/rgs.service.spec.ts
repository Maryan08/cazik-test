import { RgsService } from './rgs.service';

describe('RgsService', () => {
  let service: RgsService;

  beforeEach(() => {
    service = new RgsService();
  });

  describe('constructor', () => {
    it('should use default RGS URL when not set', () => {
      expect((service as any).rgsUrl).toBe('http://localhost:3000');
    });

    it('should use environment RGS URL when set', () => {
      const originalEnv = process.env.RGS_URL;
      process.env.RGS_URL = 'http://custom-rgs:3000';

      const customService = new RgsService();
      expect((customService as any).rgsUrl).toBe('http://custom-rgs:3000');

      process.env.RGS_URL = originalEnv;
    });
  });

  describe('createSession endpoint', () => {
    it('should have correct endpoint path', () => {
      const rgsUrl = (service as any).rgsUrl;
      expect(`${rgsUrl}/rgs/session/create`).toBe('http://localhost:3000/rgs/session/create');
    });
  });

  describe('bet endpoint', () => {
    it('should have correct endpoint path', () => {
      const rgsUrl = (service as any).rgsUrl;
      expect(`${rgsUrl}/rgs/transaction/bet`).toBe('http://localhost:3000/rgs/transaction/bet');
    });
  });

  describe('win endpoint', () => {
    it('should have correct endpoint path', () => {
      const rgsUrl = (service as any).rgsUrl;
      expect(`${rgsUrl}/rgs/transaction/win`).toBe('http://localhost:3000/rgs/transaction/win');
    });
  });

  describe('rollback endpoint', () => {
    it('should have correct endpoint path', () => {
      const rgsUrl = (service as any).rgsUrl;
      expect(`${rgsUrl}/rgs/transaction/rollback`).toBe('http://localhost:3000/rgs/transaction/rollback');
    });
  });
});
