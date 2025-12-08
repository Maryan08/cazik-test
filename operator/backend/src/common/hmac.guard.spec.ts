import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { HmacGuard } from './hmac.guard';

describe('HmacGuard', () => {
  let guard: HmacGuard;
  const secretKey = 'operator-secret-key';

  beforeEach(() => {
    guard = new HmacGuard();
  });

  const createMockContext = (signature: string | undefined, body: object): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: {
            'x-signature': signature,
          },
          body,
        }),
      }),
    } as ExecutionContext;
  };

  const generateValidSignature = (body: object): string => {
    const bodyString = JSON.stringify(body);
    return createHmac('sha256', secretKey).update(bodyString).digest('hex');
  };

  it('should allow request with valid signature', () => {
    const body = { token: 'test-token' };
    const signature = generateValidSignature(body);
    const context = createMockContext(signature, body);

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should reject request without signature', () => {
    const body = { token: 'test-token' };
    const context = createMockContext(undefined, body);

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });

  it('should reject request with invalid signature', () => {
    const body = { token: 'test-token' };
    const invalidSignature = 'invalid-signature';
    const context = createMockContext(invalidSignature, body);

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });

  it('should reject request with tampered body', () => {
    const originalBody = { token: 'original-token' };
    const signature = generateValidSignature(originalBody);
    const tamperedBody = { token: 'tampered-token' };
    const context = createMockContext(signature, tamperedBody);

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });
});
