import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  type DishCategoryId,
  DishCategoryIdEnum,
  DishChoiceKind,
  DishChoiceKindEnum,
  DishLabel,
  DishLabelEnum,
  type MeasureUnit,
  MeasureUnitEnum,
} from './dishes.entity';

export class DishChoiceOptionInputModel {
  @ApiPropertyOptional({ example: 111 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id?: number;

  @ApiProperty({ example: 'Говядина' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  priceDelta?: number;

  @ApiPropertyOptional({ example: 'Суп с говядиной', nullable: true })
  @IsOptional()
  @IsString()
  dishName?: string | null;

  @ApiPropertyOptional({ example: 1001, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  prestoHierarchicalId?: number | null;
}

export class DishChoiceGroupInputModel {
  @ApiPropertyOptional({ example: 11 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id?: number;

  @ApiPropertyOptional({ example: 'meat', enum: DishChoiceKindEnum })
  @IsOptional()
  @IsEnum(DishChoiceKindEnum)
  kind?: DishChoiceKind | null;

  @ApiProperty({ example: 'Мясо' })
  @IsString()
  title: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minSelected: number;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxSelected: number;

  @ApiProperty({ type: [DishChoiceOptionInputModel] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DishChoiceOptionInputModel)
  options: DishChoiceOptionInputModel[];
}

export class DishInputModel {
  @ApiProperty({ example: 45, description: 'Id in Presto' })
  @Type(() => Number)
  @IsNumber()
  externalId: number;

  @ApiProperty({ example: 'Ramen', description: 'Name' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Description', description: 'Description' })
  @IsString()
  description: string;

  @ApiProperty({ example: 625, description: 'Price' })
  @Type(() => Number)
  @IsNumber()
  price: number;

  @ApiProperty({ example: 450, description: 'Measure value' })
  @Type(() => Number)
  @IsNumber()
  measureValue: number;

  @ApiProperty({ example: 'g', description: 'Measure unit' })
  @IsEnum(MeasureUnitEnum)
  measureUnit: MeasureUnit;

  @ApiProperty({ example: 'hot', description: 'Category' })
  @IsEnum(DishCategoryIdEnum)
  categoryId: DishCategoryId;

  @ApiProperty({ example: ['hit'], description: 'Labels' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try { return JSON.parse(value); } catch { return []; }
    }
    return value ?? [];
  })
  @IsArray()
  @IsEnum(DishLabelEnum, { each: true })
  labels: DishLabel[] = [];

  @ApiPropertyOptional({ type: [DishChoiceGroupInputModel], description: 'Choice groups' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return [];
    if (typeof value === 'string') {
      try { return JSON.parse(value); } catch { return value; }
    }
    return value;
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DishChoiceGroupInputModel)
  choiceGroups?: DishChoiceGroupInputModel[] = [];
}

export class DishChoiceOptionViewModel {
  @ApiProperty({ example: 111 })
  id: number;
  @ApiProperty({ example: 'Говядина' })
  name: string;
  @ApiProperty({ example: 0 })
  priceDelta: number;
}

export class DishChoiceGroupViewModel {
  @ApiProperty({ example: 11 })
  id: number;
  @ApiPropertyOptional({ example: 'meat', nullable: true })
  kind?: DishChoiceKind | null;
  @ApiProperty({ example: 'Мясо' })
  title: string;
  @ApiProperty({ example: 1 })
  minSelected: number;
  @ApiProperty({ example: 1 })
  maxSelected: number;
  @ApiProperty({ type: [DishChoiceOptionViewModel] })
  options: DishChoiceOptionViewModel[];
}

export class AdminDishChoiceOptionViewModel extends DishChoiceOptionViewModel {
  @ApiPropertyOptional({ nullable: true, type: String })
  dishName: string | null;
  @ApiPropertyOptional({ nullable: true, type: Number })
  prestoHierarchicalId: number | null;
}

export class AdminDishChoiceGroupViewModel {
  @ApiProperty({ example: 11 })
  id: number;
  @ApiPropertyOptional({ example: 'meat', nullable: true })
  kind?: DishChoiceKind | null;
  @ApiProperty({ example: 'Мясо' })
  title: string;
  @ApiProperty({ example: 1 })
  minSelected: number;
  @ApiProperty({ example: 1 })
  maxSelected: number;
  @ApiProperty({ type: [AdminDishChoiceOptionViewModel] })
  options: AdminDishChoiceOptionViewModel[];
}

export class DishViewModel {
  @ApiProperty({ example: 'dfe0d850-aacb-4121-be15-138ba25969f0' })
  id: string;
  @ApiProperty({ example: 'Ramen' })
  name: string;
  @ApiProperty({ example: 'Description' })
  description: string;
  @ApiProperty({ example: 625 })
  price: number;
  @ApiProperty({ example: 450 })
  @IsNumber()
  measureValue: number;
  @ApiProperty({ example: 'g' })
  measureUnit: MeasureUnit;
  @ApiProperty({ example: 'https://example.com/image.png' })
  imageUrl: string;
  @ApiProperty({ example: 'hot' })
  categoryId: DishCategoryId;
  @ApiProperty({ example: ['hit'] })
  labels: DishLabel[];
  @ApiProperty({ type: [DishChoiceGroupViewModel] })
  choiceGroups: DishChoiceGroupViewModel[];
}

export class MenuViewModel {
  @ApiProperty({ type: [DishViewModel] })
  dishes: DishViewModel[];
}

export class AdminDishViewModel {
  @ApiProperty({ example: 'dfe0d850-aacb-4121-be15-138ba25969f0' })
  id: string;
  @ApiProperty({ example: 'Ramen' })
  name: string;
  @ApiProperty({ example: 'Description' })
  description: string;
  @ApiProperty({ example: 625 })
  price: number;
  @ApiProperty({ example: 450 })
  @IsNumber()
  measureValue: number;
  @ApiProperty({ example: 'g' })
  measureUnit: MeasureUnit;
  @ApiProperty({ example: 'https://example.com/image.png' })
  imageUrl: string;
  @ApiProperty({ example: 'hot' })
  categoryId: DishCategoryId;
  @ApiProperty({ example: ['hit'] })
  labels: DishLabel[];
  @ApiProperty({ type: [AdminDishChoiceGroupViewModel] })
  choiceGroups: AdminDishChoiceGroupViewModel[];
  @ApiProperty({ example: true })
  isActive: boolean;
  @ApiProperty({ example: 25, nullable: true })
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

export class UpdateDishStatusInput {
  @ApiProperty({ example: true, description: 'Active state' })
  @Transform(
    ({ value }) =>
      value === true || value === 'true' || value === 1 || value === '1',
  )
  @IsBoolean()
  isActive: boolean;
}
