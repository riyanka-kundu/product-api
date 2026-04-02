import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
  ValidationPipe,
  Version,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import { CONSTANTS } from '@/common/constants';
import { SingleFileInterceptor } from '@/common/interceptor/file.interceptor';
import { CreateProductDto } from '@/modules/products/dto/create-products.dto';
import { GetAllProductDto } from '@/modules/products/dto/getall-product.dto';
import { UpdateProductDto } from '@/modules/products/dto/update-products.dto';
import { ProductsService } from '@/modules/products/products.service';

@Controller('products')
@ApiTags('Products')
@ApiBearerAuth()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Version('1')
  @Post()
  @UseInterceptors(SingleFileInterceptor(CONSTANTS.PRODUCT_DIR, 'images'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Create a new product' })
  create(
    @Body(new ValidationPipe({ transform: true }))
    createProductDto: CreateProductDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.productsService.create(createProductDto, files);
  }

  @Get()
  @ApiOperation({ summary: 'Get all products' })
  @Version('1')
  findAll(
    @Query(new ValidationPipe({ transform: true }))
    getAllProductDto: GetAllProductDto,
  ) {
    return this.productsService.findAll(getAllProductDto);
  }

  @Get(':id')
  @ApiParam({
    name: 'id',
    type: String,
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Product ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get a single product' })
  @Version('1')
  findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a product' })
  @Version('1')
  @ApiParam({
    name: 'id',
    type: String,
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Product ID',
    required: true,
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(SingleFileInterceptor(CONSTANTS.PRODUCT_DIR, 'images'))
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() updateProductDto: UpdateProductDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.productsService.update({ id, updateProductDto, files });
  }

  @Version('1')
  @Delete(':id')
  @ApiParam({
    name: 'id',
    type: String,
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Product ID',
    required: true,
  })
  @ApiOperation({ summary: 'Delete a product' })
  remove(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.productsService.remove(id);
  }
}
