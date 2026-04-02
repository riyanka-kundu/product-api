import { ProductSortField, SortOrder } from '@/common/enum';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export class GetAllProductDto {
  @ApiPropertyOptional({
    type: Number,
    example: 10,
    description: 'Number of items per page',
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Limit must be a number' })
  limit?: number = 10;

  @ApiPropertyOptional({
    type: Number,
    example: 1,
    description: 'Page number',
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Page must be a number' })
  page?: number = 1;

  @ApiPropertyOptional({
    type: String,
    example: ProductSortField.CREATED_AT,
    description: 'Sort by field',
    required: false,
  })
  @IsOptional()
  @IsEnum(ProductSortField, {
    message: 'Sort by must be a valid product sort field',
  })
  sortBy?: ProductSortField = ProductSortField.CREATED_AT;

  @ApiPropertyOptional({
    type: String,
    example: SortOrder.DESC,
    description: 'Sort order',
    required: false,
  })
  @IsOptional()
  @IsEnum(SortOrder, {
    message: 'Sort order must be a valid sort order',
  })
  sortOrder?: SortOrder = SortOrder.DESC;

  @ApiPropertyOptional({
    type: String,
    example: 'search',
    description: 'Search query',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Search must be a string' })
  search?: string;
}
