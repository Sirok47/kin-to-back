import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrderEntity } from './order.entity';
import type { OrderStatus } from './order.entity';

@Entity({ name: 'OrderStatusHistory' })
export class OrderStatusHistoryEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column('uuid')
  orderId: string;

  @ManyToOne(() => OrderEntity, (order) => order.statusHistory, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'orderId' })
  order: OrderEntity;

  @Column({ type: 'varchar' })
  status: OrderStatus;

  @Column('varchar', { nullable: true })
  reason: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  changedAt: Date;
}
