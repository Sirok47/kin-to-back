import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DishEntity } from '../../MenuCRUD/dishes.entity';
import { OrderEntity } from './order.entity';
import { OrderedDishViewModel } from './order.dto';

export type OrderItemKind = 'dish' | 'addon' | 'gift';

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

  @ManyToOne(() => DishEntity, { nullable: false })
  dish: DishEntity;
  @Column('uuid')
  dishId: string;

  @Column({ type: 'varchar', default: 'dish' })
  kind: OrderItemKind;

  @Column('int', { nullable: true })
  addonId: number | null = null;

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

  constructor(id?: string, quantity?: number) {
    if (id !== undefined) this.dishId = id;
    if (quantity !== undefined) this.quantity = quantity;
  }

  mapToViewModel(): OrderedDishViewModel {
    return {
      count: this.quantity,
      name: this.dish.name,
      description: this.dish.description,
    };
  }
}
