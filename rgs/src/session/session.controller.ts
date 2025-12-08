import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SessionService } from './session.service';
import { CreateSessionDto, SessionResponseDto } from './session.dto';

@ApiTags('rgs')
@Controller('rgs/session')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Post('create')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create new game session' })
  @ApiResponse({ status: 200, type: SessionResponseDto })
  async createSession(@Body() dto: CreateSessionDto): Promise<SessionResponseDto> {
    return this.sessionService.createSession(
      dto.token,
      dto.gameCode,
      dto.operatorCode,
    );
  }
}
