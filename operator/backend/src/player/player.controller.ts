import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { PlayerService } from './player.service';
import { v4 as uuidv4 } from 'uuid';

class LoginDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  username: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  password: string;
}

class RegisterDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  username: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  password: string;
}

@ApiTags('players')
@Controller('api/players')
export class PlayerController {
  private tokens: Map<string, string> = new Map();

  constructor(private readonly playerService: PlayerService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register new player' })
  async register(@Body() dto: RegisterDto) {
    const existing = await this.playerService.findByUsername(dto.username);
    if (existing) {
      return { success: false, error: 'Username already exists' };
    }
    const player = await this.playerService.create(dto.username, dto.password);
    return {
      success: true,
      player: {
        id: player._id,
        username: player.username,
        balance: player.balance,
        currency: player.currency,
      },
    };
  }

  @Post('login')
  @ApiOperation({ summary: 'Login player' })
  async login(@Body() dto: LoginDto) {
    const player = await this.playerService.findByUsername(dto.username);
    if (!player || player.password !== dto.password) {
      return { success: false, error: 'Invalid credentials' };
    }

    const token = uuidv4();
    this.tokens.set(token, player._id.toString());

    return {
      success: true,
      token,
      player: {
        id: player._id,
        username: player.username,
        balance: player.balance,
        currency: player.currency,
      },
    };
  }

  @Get('token/:token')
  @ApiOperation({ summary: 'Get player by token' })
  async getByToken(@Param('token') token: string) {
    const playerId = this.tokens.get(token);
    if (!playerId) {
      return { success: false, error: 'Invalid token' };
    }
    const player = await this.playerService.findById(playerId);
    return {
      success: true,
      player: {
        id: player._id,
        username: player.username,
        balance: player.balance,
        currency: player.currency,
      },
    };
  }

  @Get(':id/balance')
  @ApiOperation({ summary: 'Get player balance' })
  async getBalance(@Param('id') id: string) {
    const { balance, currency } = await this.playerService.getBalance(id);
    return { balance, currency };
  }
}