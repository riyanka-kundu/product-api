import { PartialType } from '@nestjs/swagger';

import { CreateProductDto } from '@/modules/products/dto/create-products.dto';

export class UpdateProductDto extends PartialType(CreateProductDto) {}
