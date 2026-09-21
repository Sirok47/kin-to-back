import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentEntity } from './order.payment.entity';

export class OrderInputModel {
  @ApiProperty({
    example: { id: '1dab2215-ec2e-47ed-9fd0-59e532a3a257', count: 2 },
    description: 'Список пар Id блюда и заказанное количество это блюда',
  })
  nomenclature: DishListInputModel[];

  //deliveryTimeLimit: Date;

  @ApiProperty({
    example: 'г. Воронеж, ул. Мира, д. 121',
    description: 'Адрес доставки в любом формате',
  })
  @IsString()
  @Length(3, 200)
  address: string;

  @ApiProperty({ example: 'Да что угодно', description: 'Примечание к заказу' })
  @IsOptional()
  @IsString()
  @Length(0, 200)
  comment: string | null = null;

  @ApiProperty({ example: 100, description: 'Сумма, с которой нужна сдача' })
  @IsOptional()
  @IsNumberString()
  @Type(() => Number)
  changeAmount: number | null = null;
}

export class DishListInputModel {
  @ApiProperty({
    example: '1dab2215-ec2e-47ed-9fd0-59e532a3a257',
    description: 'Id заказанного блюда',
  })
  @IsUUID('4')
  id: string;

  @ApiProperty({
    example: 2,
    description: 'Количество заказанного блюда',
  })
  @IsNumberString()
  @Type(() => Number)
  count: number;
}

export class OrderViewModel {
  id: string;
  dishes: OrderedDishViewModel[];
  //payment: bool?
  state: 'created' | 'in progress' | 'in delivery' | 'delivered' | 'finished' =
    'created';
  deliveryTimeLimit: Date;
  address: string;
  comment: string | null;
  changeAmount: number | null;
}

export class OrderedDishViewModel {
  count: number;
  name: string;
  description: string;
  //cost: number; ??
}
