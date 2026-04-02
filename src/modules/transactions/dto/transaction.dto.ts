import { GetAllProductDto } from '@/modules/products/dto/getall-product.dto';
import { PickType } from '@nestjs/swagger';

export class GetAllTransactionDto extends PickType(GetAllProductDto, [
  'page',
  'limit',
  'search',
  'sortOrder',
]) {}
