import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, TransformFnParams, Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateProductDto {
  @IsNotEmpty({ message: 'name is required' })
  @IsString({ message: 'name must be a string' })
  @MinLength(3, { message: 'name must be at least 3 character long' })
  name: string;

  @IsOptional()
  @IsString({ message: 'description must be a string' })
  @MinLength(10, { message: 'description must be at least 10 character long' })
  description?: string;

  @IsNotEmpty({ message: 'price is required' })
  @Type(() => Number)
  @IsNumber({}, { message: 'price must be a number' })
  price: number;

  @ApiPropertyOptional({
    type: 'array',
    items: {
      type: 'string',
      format: 'binary',
    },
    description: 'Multiple files to upload (images, documents, etc.)',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @Transform(({ value }: TransformFnParams) => {
    if (typeof value === 'string') {
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    }
    return value;
  })
  @IsArray({ message: 'tags must be an array' })
  @ArrayNotEmpty({ message: 'tags cannot be empty' })
  @ArrayMinSize(1, { message: 'at least 1 tag is required' })
  @IsString({ each: true, message: 'each tag must be a string' })
  tags: string[];
}
