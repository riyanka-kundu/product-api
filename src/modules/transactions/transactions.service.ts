import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Stripe from 'stripe';
import { DataSource, Repository } from 'typeorm';

import { SortOrder } from '@/common/enum';
import { Cart } from '@/modules/cart/entities/cart.entity';
import { StripeService } from '@/modules/helper/stripe.service';
import { escapeLike } from '@/modules/helper/utils';
import { GetAllTransactionDto } from '@/modules/transactions/dto/transaction.dto';
import { TransactionItem } from '@/modules/transactions/entities/transaction-items.entity';
import {
  Transaction,
  TransactionStatus,
} from '@/modules/transactions/entities/transaction.entity';
import { User } from '@/modules/users/entities/user.entity';

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,

    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    private readonly stripeService: StripeService,
  ) {}

  async findOne(id: string, user: User) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, user: { id: user.id } },
      relations: ['items', 'items.product'],
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return {
      message: 'Transaction details retrieved successfully',
      data: transaction,
    };
  }

  async findAll(query: GetAllTransactionDto, user: User) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const sortOrder = query.sortOrder || SortOrder.DESC;

    const qb = this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.items', 'items')
      .where('transaction.userId = :userId', { userId: user.id });

    if (query.search) {
      qb.andWhere(
        `(transaction.paymentIntentId ILIKE :search
      OR transaction.cardBrand ILIKE :search
      OR transaction.receiptUrl ILIKE :search)`,
        { search: `%${escapeLike(query.search)}%` },
      );
    }

    qb.orderBy(
      `transaction.createdAt`,
      sortOrder.toUpperCase() as 'ASC' | 'DESC',
    )
      .skip((page - 1) * limit)
      .take(limit);

    const [transactions, total] = await qb.getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      message: 'Transactions retrieved successfully',
      data: {
        meta: {
          total,
          page,
          limit,
          search: query.search,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
          sortOrder,
        },
        docs: transactions,
      },
    };
  }

  async checkout(user: User) {
    return this.dataSource.transaction(async (manager) => {
      const userDetails = await manager.findOne(User, {
        where: { id: user.id },
      });

      if (!userDetails) throw new NotFoundException('User not found');

      const cart = await manager.findOne(Cart, {
        where: { user: { id: userDetails.id } },
        relations: ['items', 'items.product'],
      });

      if (!cart || cart.items.length === 0)
        throw new BadRequestException('Cart is empty');

      let totalValue = 0;

      const transactionItems = cart.items.map((item) => {
        const price = item.product.price;

        totalValue += price * item.quantity;

        return manager.create(TransactionItem, {
          product: item.product,
          productName: item.product.name,
          priceAtPurchase: price,
          quantity: item.quantity,
        });
      });

      const transaction = manager.create(Transaction, {
        user: userDetails,
        totalValue,
        status: TransactionStatus.PENDING,
        items: transactionItems,
      });

      await manager.save(transaction);

      const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
        cart.items.map((item) => ({
          price_data: {
            currency: 'inr',
            product_data: {
              name: item.product.name,
              description: item.product.description,
              images: item.product.images,
            },
            unit_amount: item.product.price,
          },
          quantity: item.quantity,
        }));

      const session = await this.stripeService.createCheckoutSession({
        lineItems,
        transactionId: transaction.id,
        userId: user.id,
        email: user.email,
      });

      transaction.paymentIntentId = session.id;
      await manager.save(transaction);

      return {
        message: 'Payment session created successfully',
        data: {
          paymentUrl: session.url,
        },
      };
    });
  }

  async checkPaymentStatus(sessionId: string) {
    const session = await this.stripeService.checkPaymentStatus(sessionId);

    if (session.payment_status === 'paid') {
      const paymentIntent = session.payment_intent as Stripe.PaymentIntent;
      if (paymentIntent) {
        await this.handleCheckoutCompleted(paymentIntent);
      }
    }

    const transaction = await this.transactionRepository.findOne({
      where: {
        id: (session.payment_intent as Stripe.PaymentIntent).metadata
          .transactionId,
      },
      relations: ['items', 'items.product'],
    });

    return {
      message: 'Payment status retrieved successfully',
      data: {
        status: session.payment_status,
        transaction,
      },
    };
  }

  async handleWebhook(payload: Buffer, signature: string) {
    let event: Stripe.Event;

    try {
      event = this.stripeService.constructEventFromPayload(payload, signature);
    } catch (err) {
      this.logger.error('Webhook signature verification failed', err);
      throw new BadRequestException('Invalid webhook signature');
    }

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handleCheckoutCompleted(event.data.object);
        break;

      case 'payment_intent.payment_failed':
        await this.handlePaymentFailed(event.data.object);
        break;

      default:
        this.logger.log(`Unhandled event type: ${event.type}`);
    }

    return { received: true };
  }

  private async handleCheckoutCompleted(paymentIntent: Stripe.PaymentIntent) {
    const transactionId = paymentIntent.metadata?.transactionId;
    const userId = paymentIntent.metadata?.userId;

    if (!transactionId) return;

    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    if (!transaction) return;

    if (transaction.status === TransactionStatus.COMPLETED) return;

    try {
      const fullPaymentIntent =
        await this.stripeService.stripe.paymentIntents.retrieve(
          paymentIntent.id,
          {
            expand: ['payment_method', 'latest_charge'],
          },
        );

      transaction.status = TransactionStatus.COMPLETED;
      transaction.paymentIntentId = fullPaymentIntent.id;

      const paymentMethod =
        fullPaymentIntent.payment_method as Stripe.PaymentMethod;

      if (paymentMethod?.card) {
        transaction.cardLastFour = paymentMethod.card.last4;
        transaction.cardBrand = paymentMethod.card.brand;
      }

      const latestCharge = fullPaymentIntent.latest_charge as Stripe.Charge;

      if (latestCharge && latestCharge.receipt_url) {
        transaction.receiptUrl = latestCharge.receipt_url;
      }
    } catch (error) {
      this.logger.error(
        `Failed to retrieve full payment intent: ${(error as Error).message}`,
        (error as Error).stack,
      );
      transaction.status = TransactionStatus.FAILED;
      transaction.paymentIntentId = paymentIntent.id;
    }

    await this.transactionRepository.save(transaction);

    if (userId) {
      const cart = await this.cartRepository.findOne({
        where: { user: { id: userId } },
        relations: ['items'],
      });

      if (cart) {
        cart.items = [];
        cart.totalPrice = 0;
        await this.cartRepository.save(cart);
      }
    }
    this.logger.log(`Transaction ${transactionId} completed`);
  }

  private async handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
    const transactionId = paymentIntent.metadata?.transactionId;

    if (!transactionId) return;

    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    if (!transaction) return;

    transaction.status = TransactionStatus.FAILED;
    await this.transactionRepository.save(transaction);

    this.logger.log(`Transaction ${transactionId} failed`);
  }
}
