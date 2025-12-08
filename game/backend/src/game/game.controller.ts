import { Controller, Post, Body, HttpCode, HttpStatus, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { GameService, GameSession } from './game.service';
import {
  InitGameDto,
  PlayDiceDto,
  PlayCoinFlipDto,
  InitGameResponseDto,
  PlayResponseDto,
} from './game.dto';

@ApiTags('game')
@Controller('game')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Post('dice/init')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialize Dice game session' })
  @ApiResponse({ status: 200, type: InitGameResponseDto })
  async initDice(@Body() dto: InitGameDto): Promise<InitGameResponseDto> {
    return this.gameService.initDiceGame(dto.token, dto.operator || 'demo');
  }

  @Post('dice/play')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Play Dice game' })
  @ApiResponse({ status: 200, type: PlayResponseDto })
  async playDice(@Body() dto: PlayDiceDto): Promise<PlayResponseDto> {
    return this.gameService.playDice(dto.sessionId, dto.betAmount, dto.choice);
  }

  @Post('coinflip/init')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialize Coin Flip game session' })
  @ApiResponse({ status: 200, type: InitGameResponseDto })
  async initCoinFlip(@Body() dto: InitGameDto): Promise<InitGameResponseDto> {
    return this.gameService.initCoinFlipGame(dto.token, dto.operator || 'demo');
  }

  @Post('coinflip/play')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Play Coin Flip game' })
  @ApiResponse({ status: 200, type: PlayResponseDto })
  async playCoinFlip(@Body() dto: PlayCoinFlipDto): Promise<PlayResponseDto> {
    return this.gameService.playCoinFlip(dto.sessionId, dto.betAmount, dto.choice);
  }

  @Get('session/:sessionId')
  @ApiOperation({ summary: 'Get session info' })
  async getSession(@Param('sessionId') sessionId: string): Promise<GameSession | { error: string }> {
    const session = this.gameService.getSession(sessionId);
    if (!session) {
      return { error: 'Session not found' };
    }
    return session;
  }
}
