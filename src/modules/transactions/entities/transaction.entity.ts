import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { TransactionItem } from '@/modules/transactions/entities/transaction-items.entity';
import { User } from '@/modules/users/entities/user.entity';

export enum TransactionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @ManyToOne(() => User, (user) => user.transactions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => TransactionItem, (item) => item.transaction, {
    cascade: true,
  })
  items: TransactionItem[];

  @Column({ type: 'integer' })
  totalValue: number;

  @Index()
  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  status: TransactionStatus;

  @Column({ nullable: true, type: 'text' })
  receiptUrl?: string;

  @Index()
  @Column({ nullable: true, type: 'text' })
  paymentIntentId?: string;

  @Column({ nullable: true, type: 'text' })
  cardBrand?: string;

  @Column({ nullable: true, type: 'text' })
  cardLastFour?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
