import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Cart } from '@/modules/cart/entities/cart.entity';
import { Transaction } from '@/modules/transactions/entities/transaction.entity';
import { TransactionsController } from '@/modules/transactions/transactions.controller';
import { TransactionsService } from '@/modules/transactions/transactions.service';
import { User } from '@/modules/users/entities/user.entity';
import { TransactionItem } from '@/modules/transactions/entities/transaction-items.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transaction, Cart, User, TransactionItem]),
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
