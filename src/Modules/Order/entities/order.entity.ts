import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrderedDishEntity } from './order.dish.entity';
import { OrderStatusHistoryEntity } from './order-status-history.entity';
import { UserEntity } from '../../Auth/Users/users.entity';
import {
  DishListInputModel,
  OrderInputModel,
  OrderViewModel,
} from './order.dto';

export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'cooking'
  | 'sent'
  | 'closed'
  | 'rejected';

export type PaymentMethod = 'cash' | 'card';

export type OrderAddressSnapshot = {
  locality: string;
  street: string;
  house: string;
  apartment: string;
  entrance: string;
  floor: string;
} | null;

@Entity({ name: 'Orders' })
export class OrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('int', { nullable: true })
  number: number | null;

  @ManyToOne(() => UserEntity, (user) => user.orders, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  user: UserEntity | null;
  @Column('uuid', { nullable: true })
  userId: string | null;

  @Column('varchar', { nullable: true })
  guestPhone: string | null;

  @OneToMany(() => OrderedDishEntity, (item) => item.order, {
    cascade: true,
    eager: true,
  })
  nomenclature: OrderedDishEntity[];

  @OneToMany(() => OrderStatusHistoryEntity, (history) => history.order, {
    cascade: true,
  })
  statusHistory: OrderStatusHistoryEntity[];

  @Column({ type: 'varchar', default: 'new' })
  status: OrderStatus;

  @Column('varchar', { nullable: true })
  rejectionReason: string | null = null;

  @Column({ type: 'jsonb', nullable: true })
  address: OrderAddressSnapshot;

  @Column('varchar', { nullable: true })
  accurateAddress: string | null = null;

  @Column('varchar', { nullable: true })
  comment: string | null = null;

  @Column('integer', { nullable: true })
  changeAmount: number | null = null;

  @Column({ type: 'varchar', default: 'cash' })
  paymentMethod: PaymentMethod;

  @Column('int', { default: 0 })
  discountAmount: number = 0;
  @Column('int', { default: 0 })
  deliveryPrice: number = 0;
  @Column('int', { default: 0 })
  total: number = 0;

  @Column('int', { default: 0 })
  etaMinutes: number = 0;

  @Column('boolean', { default: false })
  isBirthday: boolean = false;
  @Column('boolean', { default: false })
  isOrganization: boolean = false;
  @Column('varchar', { nullable: true })
  appliedPromotion: string | null = null;
  @Column('varchar', { nullable: true })
  giftKey: string | null = null;

  @Column('boolean', { default: false })
  anonymizeOnFinish: boolean = false;

  @Column('uuid', { unique: true, nullable: true })
  idempotencyKey: string | null = null;

  @Column('varchar', { nullable: true })
  prestoOrderId: string | null = null;
  @Column('timestamptz', { nullable: true })
  prestoSentAt: Date | null = null;
  @Column('timestamptz', { nullable: true })
  deliveryTimeLimit: Date | null = null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  getBusinessDate(timeZone = 'Europe/Moscow'): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone }).format(
      this.createdAt ?? new Date(),
    );
  }

  anonymize(): void {
    this.userId = null;
    this.user = null;
    this.guestPhone = null;
    this.comment = '';
    this.address = this.address
      ? {
          ...this.address,
          street: '',
          house: '',
          apartment: '',
          entrance: '',
          floor: '',
        }
      : null;
  }

  static createEntry(input: OrderInputModel, userId: string): OrderEntity {
    const order = new this();

    order.userId = userId;
    order.nomenclature = input.nomenclature.map((entry: DishListInputModel) => {
      return new OrderedDishEntity(entry.id, entry.count);
    });
    order.address = input.address
      ? {
          locality: input.address,
          street: '',
          house: '',
          apartment: '',
          entrance: '',
          floor: '',
        }
      : null;
    order.comment = input.comment;
    order.changeAmount = input.changeAmount;
    order.status = 'new';

    return order;
  }

  mapToViewModel(): OrderViewModel {
    return {
      id: this.id,
      address: this.address
        ? [
            this.address.locality,
            this.address.street,
            this.address.house,
          ]
            .filter(Boolean)
            .join(', ')
        : '',
      comment: this.comment,
      changeAmount: this.changeAmount,
      status: this.status,
      deliveryTimeLimit: this.deliveryTimeLimit,
      dishes: this.nomenclature.map((position: OrderedDishEntity) =>
        position.mapToViewModel(),
      ),
    };
  }
}
