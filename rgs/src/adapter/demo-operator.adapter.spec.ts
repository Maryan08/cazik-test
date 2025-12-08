import { createHmac } from 'crypto';
import { DemoOperatorAdapter } from './demo-operator.adapter';

describe('DemoOperatorAdapter', () => {
  let adapter: DemoOperatorAdapter;
  const secretKey = 'operator-secret-key';

  beforeEach(() => {
    adapter = new DemoOperatorAdapter();
  });

  describe('generateHmac', () => {
    it('should generate correct HMAC signature', () => {
      const body = { token: 'test-token' };
      const expectedSignature = createHmac('sha256', secretKey)
        .update(JSON.stringify(body))
        .digest('hex');

      const signature = (adapter as any).generateHmac(body);

      expect(signature).toBe(expectedSignature);
    });

    it('should generate different signatures for different bodies', () => {
      const body1 = { token: 'token1' };
      const body2 = { token: 'token2' };

      const sig1 = (adapter as any).generateHmac(body1);
      const sig2 = (adapter as any).generateHmac(body2);

      expect(sig1).not.toBe(sig2);
    });

    it('should generate same signature for same body', () => {
      const body = { sessionId: 'test', amount: 100 };

      const sig1 = (adapter as any).generateHmac(body);
      const sig2 = (adapter as any).generateHmac(body);

      expect(sig1).toBe(sig2);
    });
  });

  describe('shouldRetry', () => {
    it('should retry on network errors', () => {
      const error = { response: undefined };
      expect((adapter as any).shouldRetry(error)).toBe(true);
    });

    it('should retry on 500 errors', () => {
      const error = { response: { status: 500 } };
      expect((adapter as any).shouldRetry(error)).toBe(true);
    });

    it('should retry on 503 errors', () => {
      const error = { response: { status: 503 } };
      expect((adapter as any).shouldRetry(error)).toBe(true);
    });

    it('should retry on 408 timeout', () => {
      const error = { response: { status: 408 } };
      expect((adapter as any).shouldRetry(error)).toBe(true);
    });

    it('should retry on 429 rate limit', () => {
      const error = { response: { status: 429 } };
      expect((adapter as any).shouldRetry(error)).toBe(true);
    });

    it('should not retry on 400 errors', () => {
      const error = { response: { status: 400 } };
      expect((adapter as any).shouldRetry(error)).toBe(false);
    });

    it('should not retry on 401 errors', () => {
      const error = { response: { status: 401 } };
      expect((adapter as any).shouldRetry(error)).toBe(false);
    });

    it('should not retry on 404 errors', () => {
      const error = { response: { status: 404 } };
      expect((adapter as any).shouldRetry(error)).toBe(false);
    });
  });
});
