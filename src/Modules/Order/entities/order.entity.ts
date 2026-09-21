import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrderedDishEntity } from './order.dish.entity';
import { UserEntity } from '../../Auth/Users/users.entity';
import { PaymentEntity } from './order.payment.entity';
import {
  DishListInputModel,
  OrderInputModel,
  OrderViewModel,
} from './order.dto';

@Entity({ name: 'Orders' })
export class OrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => UserEntity, (user) => user.orders)
  user: UserEntity;
  @Column()
  userId: string;

  @OneToMany(() => OrderedDishEntity, (orderedDish) => orderedDish.order, {
    eager: true,
  })
  nomenclature: OrderedDishEntity[];

  @OneToOne(() => PaymentEntity, (payment) => payment.order)
  payment: PaymentEntity;

  @Column()
  state: 'created' | 'in progress' | 'in delivery' | 'delivered' = 'created';

  @Column('uuid', { nullable: true })
  externalId: string | null = null;

  @Column('timestamp with time zone')
  deliveryTimeLimit: Date;

  @Column('varchar')
  address: string;

  @Column('varchar', { nullable: true })
  accurateAddress: string | null;

  @Column('varchar', { nullable: true })
  comment: string | null;

  @Column('integer', { nullable: true })
  changeAmount: number | null;

  static createEntry(input: OrderInputModel, userId: string): OrderEntity {
    const order = new this();

    order.userId = userId;
    order.nomenclature = input.nomenclature.map((entry: DishListInputModel) => {
      return new OrderedDishEntity(entry.id, entry.count);
    });
    order.payment = new PaymentEntity();
    //order.deliveryTimeLimit = input.deliveryTimeLimit;
    order.address = input.address;
    order.comment = input.comment;
    order.changeAmount = input.changeAmount;

    return order;
  }

  mapToViewModel(): OrderViewModel {
    return {
      id: this.id,
      address: this.address,
      comment: this.comment,
      changeAmount: this.changeAmount,
      state: this.state,
      deliveryTimeLimit: this.deliveryTimeLimit,
      dishes: this.nomenclature.map((position: OrderedDishEntity) =>
        position.mapToViewModel(),
      ),
    };
  }
}
