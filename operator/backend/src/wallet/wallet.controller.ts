import { Controller, Post, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiHeader } from '@nestjs/swagger';
import { WalletService } from './wallet.service';
import { PlayerService } from '../player/player.service';
import { HmacGuard } from '../common/hmac.guard';
import { AuthenticateDto, BetDto, WinDto, RollbackDto } from './wallet.dto';

@ApiTags('wallet')
@Controller('api/wallet')
export class WalletController {
  private tokens: Map<string, string> = new Map();

  constructor(
    private readonly walletService: WalletService,
    private readonly playerService: PlayerService,
  ) {
    this.initDemoPlayer();
  }

  private async initDemoPlayer() {
    try {
      const existing = await this.playerService.findByUsername('demo_player');
      if (!existing) {
        const player = await this.playerService.create('demo_player', 'demo123');
        this.tokens.set('demo-token', player._id.toString());
      } else {
        this.tokens.set('demo-token', existing._id.toString());
      }
    } catch (error) {
      console.log('Demo player init will be done on first use');
    }
  }

  @Post('authenticate')
  @UseGuards(HmacGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate player token' })
  @ApiHeader({ name: 'X-Signature', description: 'HMAC-SHA256 signature' })
  async authenticate(@Body() dto: AuthenticateDto) {
    let playerId = this.tokens.get(dto.token);

    if (!playerId) {
      let player = await this.playerService.findByUsername('demo_player');
      if (!player) {
        player = await this.playerService.create('demo_player', 'demo123');
      }
      playerId = player._id.toString();
      this.tokens.set(dto.token, playerId);
    }

    const player = await this.playerService.findById(playerId);

    return {
      userId: player._id.toString(),
      balance: player.balance,
      currency: player.currency,
    };
  }

  @Post('bet')
  @UseGuards(HmacGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process bet transaction' })
  @ApiHeader({ name: 'X-Signature', description: 'HMAC-SHA256 signature' })
  async bet(@Body() dto: BetDto) {
    this.ensureSession(dto.sessionId);
    const result = await this.walletService.bet(
      dto.sessionId,
      dto.amount,
      dto.transactionId,
      dto.roundId,
    );
    return result;
  }

  @Post('win')
  @UseGuards(HmacGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process win transaction' })
  @ApiHeader({ name: 'X-Signature', description: 'HMAC-SHA256 signature' })
  async win(@Body() dto: WinDto) {
    this.ensureSession(dto.sessionId);
    const result = await this.walletService.win(
      dto.sessionId,
      dto.amount,
      dto.transactionId,
      dto.roundId,
    );
    return result;
  }

  @Post('rollback')
  @UseGuards(HmacGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rollback transaction' })
  @ApiHeader({ name: 'X-Signature', description: 'HMAC-SHA256 signature' })
  async rollback(@Body() dto: RollbackDto) {
    this.ensureSession(dto.sessionId);
    const result = await this.walletService.rollback(
      dto.sessionId,
      dto.transactionId,
      dto.originalTransactionId,
    );
    return result;
  }

  registerToken(token: string, playerId: string): void {
    this.tokens.set(token, playerId);
  }

  private ensureSession(sessionId: string): void {
    const session = this.walletService.getSession(sessionId);
    if (!session) {
      const playerId = Array.from(this.tokens.values())[0];
      if (playerId) {
        this.walletService.setSession(sessionId, playerId);
      }
    }
  }
}