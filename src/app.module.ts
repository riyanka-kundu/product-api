import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { JwtAuthGuard } from '@/common/guard/jwt-auth.guard';
import { AuthModule } from '@/modules/auth/auth.module';
import { CartModule } from '@/modules/cart/cart.module';
import { CartItem } from '@/modules/cart/entities/cart-item.entity';
import { Cart } from '@/modules/cart/entities/cart.entity';
import { HelperModule } from '@/modules/helper/helper.module';
import { Products } from '@/modules/products/entities/products.entity';
import { ProductsModule } from '@/modules/products/products.module';
import { TransactionItem } from '@/modules/transactions/entities/transaction-items.entity';
import { Transaction } from '@/modules/transactions/entities/transaction.entity';
import { TransactionsModule } from '@/modules/transactions/transactions.module';
import { User } from '@/modules/users/entities/user.entity';
import { UsersModule } from '@/modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.getOrThrow<string>('DB_URI'),
        entities: [
          User,
          Products,
          Cart,
          CartItem,
          Transaction,
          TransactionItem,
        ],
        synchronize:
          configService.getOrThrow<string>('NODE_ENV') !== 'production',
      }),
    }),
    ProductsModule,
    AuthModule,
    UsersModule,
    HelperModule,
    CartModule,
    TransactionsModule,
  ],
  controllers: [],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
