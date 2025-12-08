import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac } from 'crypto';
import { Request } from 'express';

@Injectable()
export class HmacGuard implements CanActivate {
  private readonly secretKey: string;

  constructor() {
    this.secretKey = process.env.HMAC_SECRET || 'operator-secret-key';
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const signature = request.headers['x-signature'] as string;

    if (!signature) {
      throw new UnauthorizedException('Missing X-Signature header');
    }

    const body = request.body;
    const expectedSignature = this.generateHmac(body);

    if (signature !== expectedSignature) {
      throw new UnauthorizedException('Invalid signature');
    }

    return true;
  }

  private generateHmac(body: object): string {
    const bodyString = JSON.stringify(body);
    return createHmac('sha256', this.secretKey).update(bodyString).digest('hex');
  }
}