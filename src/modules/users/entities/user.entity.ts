import { Cart } from '@/modules/cart/entities/cart.entity';
import { Transaction } from '@/modules/transactions/entities/transaction.entity';
import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'product-users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text', { nullable: false })
  name: string;

  @Index({ unique: true })
  @Column('text', { nullable: false })
  email: string;

  @Column({ type: 'text', nullable: true })
  profilePicture: string;

  @Exclude()
  @Column({ type: 'text', nullable: false, select: false })
  password: string;

  @Exclude()
  @Column({ type: 'simple-json', nullable: true, select: false })
  authTokens: string[];

  @Index()
  @Column({ type: 'text', nullable: true })
  stripeCustomerId?: string;

  @OneToOne(() => Cart, (cart) => cart.user)
  cart: Cart;

  @OneToMany(() => Transaction, (transaction) => transaction.user)
  transactions: Transaction[];

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
