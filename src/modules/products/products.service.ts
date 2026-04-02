import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CONSTANTS } from '@/common/constants';
import { ProductSortField, SortOrder } from '@/common/enum';
import { escapeLike } from '@/modules/helper/utils';
import { CreateProductDto } from '@/modules/products/dto/create-products.dto';
import { GetAllProductDto } from '@/modules/products/dto/getall-product.dto';
import { UpdateProductDto } from '@/modules/products/dto/update-products.dto';
import { Products } from '@/modules/products/entities/products.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Products)
    private readonly productsRepository: Repository<Products>,
    private readonly configService: ConfigService,
  ) {}

  async create(
    createProductDto: CreateProductDto,
    files?: Express.Multer.File[],
  ) {
    if (files?.length) {
      for (const file of files) {
        if (!createProductDto[file.fieldname]) {
          createProductDto[file.fieldname] = [];
        }

        createProductDto[file.fieldname].push(
          `${this.configService.getOrThrow<string>('BACKEND_URL')}/uploads/${CONSTANTS.PRODUCT_DIR}/${file.filename}`,
        );
      }
    }

    const product = await this.productsRepository.save({
      ...createProductDto,
      price: Math.round(createProductDto.price * 100),
    });

    if (!product)
      throw new BadRequestException(
        'Failed to create a product, please try again later.',
      );

    return {
      message: 'Product created successfully!',
      data: product,
    };
  }

  async findAll(query: GetAllProductDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const sortBy = query.sortBy || ProductSortField.CREATED_AT;
    const sortOrder = query.sortOrder || SortOrder.DESC;

    const qb = this.productsRepository.createQueryBuilder('product');

    if (query.search) {
      const searchValue = `%${escapeLike(query.search)}%`;
      const numericValue = Number(query.search);
      const isNumeric = !isNaN(numericValue);

      qb.where(
        `
    product.name ILIKE :search
    OR product.description ILIKE :search
    OR product.tags::text ILIKE :search
    ${isNumeric ? 'OR product.price = :numericValue' : ''}
    `,
        isNumeric
          ? { search: searchValue, numericValue }
          : { search: searchValue },
      );
    }

    qb.orderBy(`product.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [products, total] = await qb.getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      message: 'Products retrieved successfully!',
      data: {
        meta: {
          total,
          page,
          limit,
          search: query.search,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
          sortBy,
          sortOrder,
        },
        docs: products,
      },
    };
  }

  async findOne(id: string) {
    const product = await this.productsRepository.findOne({
      where: {
        id,
      },
    });

    if (!product) throw new NotFoundException('Product not found!');

    return {
      message: 'Product retrieved successfully!',
      data: product,
    };
  }

  async update({
    id,
    updateProductDto,
    files,
  }: {
    id: string;
    updateProductDto: UpdateProductDto;
    files?: Express.Multer.File[];
  }) {
    if (files?.length) {
      for (const file of files) {
        if (!updateProductDto[file.fieldname]) {
          updateProductDto[file.fieldname] = [];
        }

        updateProductDto[file.fieldname].push(
          `${this.configService.getOrThrow<string>('BACKEND_URL')}/uploads/${CONSTANTS.PRODUCT_DIR}/${file.filename}`,
        );
      }
    }
    const product = await this.productsRepository.findOne({
      where: {
        id: id,
      },
    });

    if (!product)
      throw new BadRequestException('Product with id: %s not found!', id);

    const res = await this.productsRepository.update(
      { id },
      {
        ...updateProductDto,
      },
    );
    if (res.affected === 0)
      throw new BadRequestException(
        'Failed to update product, please try again later.',
      );

    const updatedProduct = await this.productsRepository.findOne({
      where: {
        id,
      },
    });
    if (!updatedProduct) throw new NotFoundException('Product not found!');

    return {
      message: 'Product updated successfully!',
      data: updatedProduct,
    };
  }

  async remove(id: string) {
    const productToBeDeleted = await this.productsRepository.findOne({
      where: {
        id,
      },
    });

    if (!productToBeDeleted)
      throw new NotFoundException('Product with id: %s not found!', id);

    await this.productsRepository.delete({ id });
    return { message: `Product with id ${id} deleted successfully` };
  }
}
