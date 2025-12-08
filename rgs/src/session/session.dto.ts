import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSessionDto {
  @ApiProperty()
  @IsString()
  token: string;

  @ApiProperty()
  @IsString()
  gameCode: string;

  @ApiProperty()
  @IsString()
  operatorCode: string;
}

export class SessionResponseDto {
  @ApiProperty()
  sessionId: string;

  @ApiProperty()
  balance: number;

  @ApiProperty()
  currency: string;
}
