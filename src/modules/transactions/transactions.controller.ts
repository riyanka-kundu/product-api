import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  type RawBodyRequest,
  Req,
  Version,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { LoginUser } from '@/common/decorator/login-user.decorator';
import { Public } from '@/common/decorator/public.decorator';
import { GetAllTransactionDto } from '@/modules/transactions/dto/transaction.dto';
import { TransactionsService } from '@/modules/transactions/transactions.service';
import { User } from '@/modules/users/entities/user.entity';

@Controller('transactions')
@ApiTags('Transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get('checkout')
  @Version('1')
  @ApiBearerAuth()
  checkout(@LoginUser() user: User) {
    return this.transactionsService.checkout(user);
  }

  @Get('status/:sessionId')
  @Version('1')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check payment status' })
  checkPaymentStatus(@Param('sessionId') sessionId: string) {
    return this.transactionsService.checkPaymentStatus(sessionId);
  }

  @Get()
  @Version('1')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get all transactions with pagination, sorting and searching',
  })
  findAll(@Query() query: GetAllTransactionDto, @LoginUser() user: User) {
    return this.transactionsService.findAll(query, user);
  }

  @Get(':id')
  @ApiBearerAuth()
  @Version('1')
  findOne(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @LoginUser() user: User,
  ) {
    return this.transactionsService.findOne(id, user);
  }

  @Post('stripe-webhook')
  @Version('1')
  @Public()
  async handleStripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    const rawBody = req.rawBody;

    if (!rawBody) {
      throw new BadRequestException('Raw body not available');
    }

    try {
      return await this.transactionsService.handleWebhook(rawBody, signature);
    } catch (error) {
      console.error('Error handling webhook:', error);
      throw error;
    }
  }
}
