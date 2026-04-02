import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateCartDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Product ID',
    required: true,
    type: String,
  })
  @IsNotEmpty({ message: 'Product Id is required' })
  @IsUUID('4', { message: 'Product Id must be UUID v4' })
  productId: string;
}
