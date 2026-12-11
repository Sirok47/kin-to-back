import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import type { OrderStatus } from './order.entity';

export class OrderInputModel {
  @ApiProperty({
    example: { id: '1dab2215-ec2e-47ed-9fd0-59e532a3a257', count: 2 },
    description: 'Массив id блюда и количество',
  })
  nomenclature: DishListInputModel[];

  @ApiProperty({
    example: 'г. Тосно, ул. Ленина, д. 1',
    description: 'Адрес доставки',
  })
  @IsString()
  @Length(3, 200)
  address: string;

  @ApiProperty({ example: 'Без лука', description: 'Комментарий к заказу' })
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
    description: 'Id блюда',
  })
  @IsUUID('4')
  id: string;

  @ApiProperty({
    example: 2,
    description: 'Количество',
  })
  @IsNumberString()
  @Type(() => Number)
  count: number;
}

export class OrderViewModel {
  id: string;
  dishes: OrderedDishViewModel[];
  status: OrderStatus = 'new';
  deliveryTimeLimit: Date | null;
  address: string;
  comment: string | null;
  changeAmount: number | null;
}

export class OrderedDishViewModel {
  count: number;
  name: string;
  description: string;
}
