import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { TransactionService } from './transaction.service';
import { BetDto, WinDto, RollbackDto, TransactionResponseDto } from './transaction.dto';

@ApiTags('rgs')
@Controller('rgs/transaction')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Post('bet')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process bet transaction' })
  @ApiResponse({ status: 200, type: TransactionResponseDto })
  async bet(@Body() dto: BetDto): Promise<TransactionResponseDto> {
    return this.transactionService.bet(dto.sessionId, dto.amount, dto.roundId);
  }

  @Post('win')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process win transaction' })
  @ApiResponse({ status: 200, type: TransactionResponseDto })
  async win(@Body() dto: WinDto): Promise<TransactionResponseDto> {
    return this.transactionService.win(dto.sessionId, dto.amount, dto.roundId);
  }

  @Post('rollback')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rollback transaction' })
  async rollback(@Body() dto: RollbackDto): Promise<{ success: boolean; balance: number }> {
    return this.transactionService.rollback(dto.sessionId, dto.originalTransactionId);
  }
}
