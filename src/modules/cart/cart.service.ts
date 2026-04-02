import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Products } from '@/modules/products/entities/products.entity';
import { User } from '@/modules/users/entities/user.entity';
import { CreateCartDto } from './dto/create-cart.dto';
import { CartItem } from './entities/cart-item.entity';
import { Cart } from './entities/cart.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
    @InjectRepository(Products)
    private readonly productsRepository: Repository<Products>,
  ) {}

  async create(createCartDto: CreateCartDto, user: User) {
    const product = await this.productsRepository.findOne({
      where: { id: createCartDto.productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    let cart = await this.cartRepository.findOne({
      where: { user: { id: user.id } },
      relations: ['items', 'items.product'],
    });

    if (!cart) {
      cart = this.cartRepository.create({
        user,
        items: [],
        totalPrice: 0,
      });
      await this.cartRepository.save(cart);
    }

    const existingCartItem = cart.items.find(
      (item) => item.product.id === createCartDto.productId,
    );

    if (existingCartItem) {
      existingCartItem.quantity += 1;
      await this.cartItemRepository.save(existingCartItem);
    } else {
      const newCartItem = this.cartItemRepository.create({
        cart,
        product,
        quantity: 1,
      });
      await this.cartItemRepository.save(newCartItem);
      cart.items.push(newCartItem);
    }

    await this.updateCartTotal(cart.id);

    return {
      message: 'Item added to cart successfully',
    };
  }

  async findAll(user: User) {
    const cart = await this.cartRepository.findOne({
      where: { user: { id: user.id } },
      relations: ['items', 'items.product'],
    });

    if (!cart) {
      return {
        message: 'Cart retrieved successfully',
        data: {
          items: [],
          subTotal: 0,
          totalItems: 0,
        },
      };
    }

    const totalItems = cart.items.reduce((acc, item) => acc + item.quantity, 0);

    const items = cart.items.map((item) => ({
      quantity: item.quantity,
      product: {
        id: item.product.id,
        name: item.product.name,
        description: item.product.description,
        price: item.product.price,
        images: item.product.images,
      },
    }));

    return {
      message: 'Cart retrieved successfully',
      data: {
        items,
        subTotal: cart.totalPrice,
        totalItems,
      },
    };
  }

  async remove(productId: string, user: User) {
    const cart = await this.cartRepository.findOne({
      where: { user: { id: user.id } },
      relations: ['items', 'items.product'],
    });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const cartItem = cart.items.find(
      (item) => item.product.id === productId || item.id === productId,
    );

    if (!cartItem) {
      throw new NotFoundException('Item not found in cart');
    }

    if (cartItem.quantity > 1) {
      cartItem.quantity -= 1;
      await this.cartItemRepository.save(cartItem);
    } else {
      await this.cartItemRepository.remove(cartItem);
    }

    await this.updateCartTotal(cart.id);

    return {
      message: 'Item removed from cart successfully',
    };
  }

  private async updateCartTotal(cartId: string) {
    const cart = await this.cartRepository.findOne({
      where: { id: cartId },
      relations: ['items', 'items.product'],
    });

    if (cart) {
      const total = cart.items.reduce(
        (acc, item) => acc + Number(item.product.price) * item.quantity,
        0,
      );
      cart.totalPrice = total;
      await this.cartRepository.save(cart);
    }
  }
}
