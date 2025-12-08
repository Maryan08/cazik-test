import { IsString, IsNumber, IsEnum, Min, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class InitGameDto {
  @ApiProperty()
  @IsString()
  token: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  operator?: string;
}

export class PlayDiceDto {
  @ApiProperty()
  @IsString()
  sessionId: string;

  @ApiProperty()
  @IsNumber()
  @Min(1)
  betAmount: number;

  @ApiProperty({ enum: ['high', 'low'] })
  @IsEnum(['high', 'low'])
  choice: 'high' | 'low';
}

export class PlayCoinFlipDto {
  @ApiProperty()
  @IsString()
  sessionId: string;

  @ApiProperty()
  @IsNumber()
  @Min(1)
  betAmount: number;

  @ApiProperty({ enum: ['heads', 'tails'] })
  @IsEnum(['heads', 'tails'])
  choice: 'heads' | 'tails';
}

export class InitGameResponseDto {
  @ApiProperty()
  sessionId: string;

  @ApiProperty()
  balance: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  availableBets: number[];

  @ApiProperty()
  gameInfo: {
    name: string;
    rtp: number;
  };
}

export class PlayResponseDto {
  @ApiProperty()
  result: number | string;

  @ApiProperty()
  win: boolean;

  @ApiProperty()
  winAmount: number;

  @ApiProperty()
  balance: number;

  @ApiProperty()
  roundId: string;
}
