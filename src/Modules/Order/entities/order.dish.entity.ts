import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DishEntity } from '../../MenuCRUD/dishes.entity';
import { OrderEntity } from './order.entity';
import {
  AdminOrderItemViewModel,
  OrderHistoryItemViewModel,
  OrderedDishViewModel,
} from './order.dto';

export type OrderItemKind = 'dish' | 'addon' | 'gift';

const GIFT_NAMES: Record<string, string> = {
  dessert: 'Десерт',
  lemonade: 'Лимонад',
  'kiwi-banana': 'Киви-банан',
};

function resolveItemName(item: OrderedDishEntity): string {
  if (item.dish?.name) return item.dish.name;
  if (item.kind === 'gift') {
    const giftKey = item.modifiers?.[0] ?? null;
    return giftKey ? (GIFT_NAMES[giftKey] ?? giftKey) : 'Gift';
  }
  return item.kind === 'addon' ? 'Addon' : 'Item';
}

@Entity({ name: 'OrderedDishes' })
export class OrderedDishEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => OrderEntity, (order) => order.nomenclature, {
    onDelete: 'CASCADE',
  })
  order: OrderEntity;
  @Column('uuid')
  orderId: string;

  @ManyToOne(() => DishEntity, { nullable: true })
  dish: DishEntity | null;
  @Column('uuid', { nullable: true })
  dishId: string | null;

  @Column({ type: 'varchar', default: 'dish' })
  kind: OrderItemKind;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  optionIds: number[] = [];

  @Column({ type: 'jsonb', default: () => "'[]'" })
  modifiers: string[] = [];

  @Column({ type: 'integer' })
  quantity: number;

  @Column('int', { default: 0 })
  unitPrice: number = 0;

  @Column('int', { default: 0 })
  discountAmount: number = 0;

  @Column('int', { default: 0 })
  total: number = 0;

  constructor(id?: string | null, quantity?: number) {
    if (id !== undefined) this.dishId = id;
    if (quantity !== undefined) this.quantity = quantity;
  }

  mapToViewModel(): OrderedDishViewModel {
    return {
      count: this.quantity,
      name: this.dish?.name ?? '',
      description: this.dish?.description ?? '',
    };
  }

  mapToHistoryItemViewModel(): OrderHistoryItemViewModel {
    return {
      id: this.id,
      kind: this.kind ?? 'dish',
      productId: this.dishId ?? null,
      addonId: this.kind === 'addon' ? (this.dishId ?? null) : null,
      optionIds: Array.isArray(this.optionIds) ? this.optionIds : [],
      name: resolveItemName(this),
      image: this.dish?.imagePath ?? null,
      price: this.unitPrice ?? 0,
      quantity: this.quantity ?? 0,
    };
  }

  mapToAdminOrderItemViewModel(): AdminOrderItemViewModel {
    return {
      name: resolveItemName(this),
      quantity: this.quantity ?? 0,
      category: this.dish?.categoryId ?? 'gift',
      modifiers: Array.isArray(this.modifiers) ? this.modifiers : [],
    };
  }
}
