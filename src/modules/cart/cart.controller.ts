import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  ValidationPipe,
  Version,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { LoginUser } from '@/common/decorator/login-user.decorator';
import { User } from '@/modules/users/entities/user.entity';
import { CartService } from './cart.service';
import { CreateCartDto } from './dto/create-cart.dto';

@Controller('cart')
@ApiTags('Cart')
@ApiBearerAuth()
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Version('1')
  @Post()
  @ApiOperation({ summary: 'Add item to cart' })
  create(
    @Body(new ValidationPipe({ transform: true }))
    createCartDto: CreateCartDto,
    @LoginUser() user: User,
  ) {
    return this.cartService.create(createCartDto, user);
  }

  @Version('1')
  @Get()
  @ApiOperation({ summary: 'Get user cart' })
  findAll(@LoginUser() user: User) {
    return this.cartService.findAll(user);
  }

  @Version('1')
  @Delete(':productId')
  @ApiOperation({ summary: 'Remove item from cart' })
  remove(
    @Param('productId', new ParseUUIDPipe({ version: '4' })) productId: string,
    @LoginUser() user: User,
  ) {
    return this.cartService.remove(productId, user);
  }
}
