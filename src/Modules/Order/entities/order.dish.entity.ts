import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { DishEntity } from '../../MenuCRUD/dishes.entity';
import { OrderEntity } from './order.entity';
import { OrderedDishViewModel } from './order.dto';

@Entity({ name: 'OrderedDishes' })
export class OrderedDishEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => OrderEntity, (order) => order.nomenclature)
  order: OrderEntity;
  @Column()
  orderId: string;

  @ManyToOne(() => DishEntity)
  dish: DishEntity;
  @Column()
  dishId: string;

  @Column({ type: 'integer' })
  count: number;

  constructor(id: string, count: number) {
    this.dishId = id;
    this.count = count;
  }

  mapToViewModel(): OrderedDishViewModel {
    return {
      count: this.count,
      name: this.dish.name,
      description: this.dish.description,
    };
  }
}
