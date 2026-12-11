import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsString,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  type DishCategoryId,
  DishCategoryIdEnum,
  DishLabel,
  DishLabelEnum,
  type MeasureUnit,
  MeasureUnitEnum,
} from './dishes.entity';

export class DishInputModel {
  @ApiProperty({
    example: 45,
    description:
      'Id блюда из Presto, можно получить запросив список блюд из Presto',
  })
  @Type(() => Number)
  @IsNumber()
  externalId: number;

  @ApiProperty({
    example: 'Даджин-Куги с картофелем под сырным соусом',
    description: 'Название блюда',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'Нежное куриное филе, подается с картофелем под сырным соусом.',
    description: 'Описание блюда',
  })
  @IsString()
  description: string;

  @ApiProperty({
    example: 625,
    description: 'Цена блюда (в будущем из престо)',
  })
  @Type(() => Number)
  @IsNumber()
  price: number; //TODO: брать цену из presto - да

  @ApiProperty({
    example: 450,
    description: 'Число в единицах измерения',
  })
  @Type(() => Number)
  @IsNumber()
  measureValue: number;

  @ApiProperty({ example: 'g', description: 'Единица измерения' })
  @IsEnum(MeasureUnitEnum)
  measureUnit: MeasureUnit;

  @ApiProperty({ example: 'hot', description: 'Категория блюда' })
  @IsEnum(DishCategoryIdEnum)
  categoryId: DishCategoryId;

  @ApiProperty({ example: ['hit'], description: 'Массив тегов блюда' })
  @Transform(({ value }) => JSON.parse(value))
  @IsArray()
  @IsEnum(DishLabelEnum, { each: true })
  labels: DishLabel[];

  //choiceGroups: DishChoiceGroup[] TODO
}

export class DishViewModel {
  @ApiProperty({
    example: 'dfe0d850-aacb-4121-be15-138ba25969f0',
    description:
      'ID для обозначения блюда между клиентом и сервером в формате UUID v4',
  })
  id: string;
  @ApiProperty({
    example: 'Даджин-Куги с картофелем под сырным соусом',
    description: 'Название блюда',
  })
  name: string;
  @ApiProperty({
    example: 'Нежное куриное филе, подается с картофелем под сырным соусом.',
    description: 'Описание блюда',
  })
  description: string;
  @ApiProperty({ example: 625, description: 'Цена блюда' })
  price: number;

  @ApiProperty({
    example: 450,
    description: 'Число в единицах измерения',
  })
  @IsNumber()
  measureValue: number;

  @ApiProperty({ example: 'g', description: 'Единица измерения' })
  measureUnit: MeasureUnit;

  @ApiProperty({
    example:
      'https://msbgqrxjlaikpywovuvj.storage.supabase.co/storage/v1/object/public/Kin-to_stash/1764265127824.png',
    description: 'Ссылка на облако с изображением блюда',
  })
  imageLink: string;

  @ApiProperty({ example: 'hot', description: 'Категория блюда' })
  categoryId: DishCategoryId;

  @ApiProperty({ example: ['hit'], description: 'Массив тегов блюда' })
  labels: DishLabel[];

  // @ApiProperty({
  //   example: true,
  //   description: 'Указывает доступно ли к заказу блюдо',
  // })
  // isActive: boolean;
}

export class MenuViewModel {
  @ApiProperty({ type: [DishViewModel] })
  dishes: DishViewModel[];
}

export class AdminDishViewModel {
  @ApiProperty({
    example: 'dfe0d850-aacb-4121-be15-138ba25969f0',
    description:
      'ID для обозначения блюда между клиентом и сервером в формате UUID v4',
  })
  id: string;
  @ApiProperty({
    example: 'Даджин-Куги с картофелем под сырным соусом',
    description: 'Название блюда',
  })
  name: string;
  @ApiProperty({
    example: 'Нежное куриное филе, подается с картофелем под сырным соусом.',
    description: 'Описание блюда',
  })
  description: string;
  @ApiProperty({ example: 625, description: 'Цена блюда' })
  price: number;

  @ApiProperty({
    example: 450,
    description: 'Число в единицах измерения',
  })
  @IsNumber()
  measureValue: number;

  @ApiProperty({ example: 'g', description: 'Единица измерения' })
  measureUnit: MeasureUnit;

  @ApiProperty({
    example:
      'https://msbgqrxjlaikpywovuvj.storage.supabase.co/storage/v1/object/public/Kin-to_stash/1764265127824.png',
    description: 'Ссылка на облако с изображением блюда',
  })
  imageLink: string;

  @ApiProperty({ example: 'hot', description: 'Категория блюда' })
  categoryId: DishCategoryId;

  @ApiProperty({ example: ['hit'], description: 'Массив тегов блюда' })
  labels: DishLabel[];

  @ApiProperty({
    example: true,
    description: 'Указывает доступно ли к заказу блюдо',
  })
  isActive: boolean;

  @ApiProperty({
    example: 25,
    description: 'Id позиции в presto.',
  })
  prestoHierarchicalId: number | null;
}

export class AdminMenuViewModel {
  @ApiProperty({ type: [AdminDishViewModel] })
  dishes: AdminDishViewModel[];
}

export class dishId {
  @IsUUID()
  id: string;
}

export class activeStateInput {
  @Transform(({ value }) => value === 'true' || value === '1')
  @IsBoolean()
  status: boolean;
}
