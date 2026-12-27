import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import type { OrderStatus } from './order.entity';

export class OrderInputModel {
  @ApiProperty({
    example: { id: '1dab2215-ec2e-47ed-9fd0-59e532a3a257', count: 2 },
    description: 'Массив id блюда и количество',
  })
  nomenclature: DishListInputModel[];

  @ApiProperty({
    example: 'г. Южно, ул. Ленина, д. 1',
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
  @Type(() => Number)
  @IsInt()
  @Min(0)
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
  @Type(() => Number)
  @IsInt()
  @Min(1)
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

export class OrderHistoryItemViewModel {
  id: string;
  kind: 'dish' | 'addon' | 'gift';
  productId: string | null;
  addonId: string | null;
  optionIds: number[];
  name: string;
  image: string | null;
  price: number;
  quantity: number;
}

export class OrderHistoryViewModel {
  id: string;
  number: number | null;
  businessDate: string;
  createdAt: string;
  deliveryType: 'delivery' | 'pickup';
  itemsTotal: number;
  discountAmount: number;
  deliveryPrice: number;
  totalPrice: number;
  status: OrderStatus;
  items: OrderHistoryItemViewModel[];
}

export class OrderHistoryResponse {
  orders: OrderHistoryViewModel[];
}

export enum PromotionSourceEnum {
  birthday = 'birthday',
  organization = 'organization',
  orderTier = 'order-tier',
  pickupLemonade = 'pickup-lemonade',
}
export type PromotionSource =
  | 'birthday'
  | 'organization'
  | 'order-tier'
  | 'pickup-lemonade';

export enum PaymentMethodEnum {
  cash = 'cash',
  card = 'card',
}

export class AddressFieldsDto {
  @ApiProperty({ example: 'Южно-Сахалинск' })
  @IsString()
  @Length(1, 100)
  locality: string;
  @ApiProperty({ example: 'Ленина' })
  @IsString()
  @Length(1, 200)
  street: string;
  @ApiProperty({ example: '1' })
  @IsString()
  @Length(1, 50)
  house: string;
  @ApiPropertyOptional({ example: '10' })
  @IsOptional()
  @IsString()
  apartment: string = '';
  @ApiPropertyOptional({ example: '2' })
  @IsOptional()
  @IsString()
  entrance: string = '';
  @ApiPropertyOptional({ example: '3' })
  @IsOptional()
  @IsString()
  floor: string = '';
}

export class OrderRequestItemDto {
  @ApiProperty({ example: 'dfe0d850-aacb-4121-be15-138ba25969f0' })
  @IsUUID('4')
  dishId: string;

  @ApiProperty({ example: 2 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: [112], type: [Number] })
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  optionIds: number[] = [];
}

export class OrderRequestAddonDto {
  @ApiProperty({ example: 'dfe0d850-aacb-4121-be15-138ba25969f0' })
  @IsUUID('4')
  addonId: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;
}

export class OrderRequestDto {
  @ApiProperty({ type: [OrderRequestItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderRequestItemDto)
  items: OrderRequestItemDto[];

  @ApiProperty({ type: [OrderRequestAddonDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderRequestAddonDto)
  addons: OrderRequestAddonDto[] = [];

  @ApiProperty({ example: 'pickup', enum: ['delivery', 'pickup'] })
  @IsEnum(['delivery', 'pickup'] as const)
  deliveryType: 'delivery' | 'pickup';

  @ApiPropertyOptional({ type: AddressFieldsDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => AddressFieldsDto)
  address: AddressFieldsDto | null = null;

  @ApiProperty({ example: false })
  @IsBoolean()
  isBirthday: boolean = false;

  @ApiProperty({ example: false })
  @IsBoolean()
  isOrganization: boolean = false;

  @ApiPropertyOptional({ enum: PromotionSourceEnum, nullable: true })
  @IsOptional()
  @IsEnum(PromotionSourceEnum)
  promotionSource: PromotionSource | null = null;

  @ApiPropertyOptional({ enum: ['dessert', 'lemonade', 'kiwi-banana'], nullable: true })
  @IsOptional()
  @IsEnum(['dessert', 'lemonade', 'kiwi-banana'] as const)
  giftKey: 'dessert' | 'lemonade' | 'kiwi-banana' | null = null;
}

export class CreateOrderRequestDto extends OrderRequestDto {
  @ApiProperty({ example: 'Иван' })
  @IsString()
  @Length(1, 100)
  customerName: string;

  @ApiProperty({ example: '+79991234567' })
  @IsString()
  @Length(5, 30)
  customerPhone: string;

  @ApiProperty({ enum: PaymentMethodEnum })
  @IsEnum(PaymentMethodEnum)
  paymentMethod: 'cash' | 'card';

  @ApiProperty({ example: '' })
  @IsString()
  @Length(0, 300)
  comment: string = '';

  @ApiProperty({ example: 1095 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expectedTotal: number;

  @ApiPropertyOptional({ example: 5000, nullable: true, description: 'Сумма, с которой нужна сдача' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  changeAmount?: number | null;
}

export class OrderQuoteItemView {
  dishId: string;
  optionIds: number[];
  name: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  total: number;
}

export class OrderQuoteAddonView {
  addonId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export class OrderQuoteViewModel {
  items: OrderQuoteItemView[];
  addons: OrderQuoteAddonView[];
  itemsTotal: number;
  discountAmount: number;
  deliveryPrice: number | null;
  total: number | null;
  availablePromotions: PromotionSource[];
  appliedPromotion: PromotionSource | null;
}

export class CreateOrderResponseDto {
  id: string;
  number: number;
  businessDate: string;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export enum OrderStatusEnum {
  new = 'new',
  accepted = 'accepted',
  cooking = 'cooking',
  sent = 'sent',
  closed = 'closed',
  rejected = 'rejected',
}

export class UpdateOrderStatusRequestDto {
  @ApiProperty({ enum: OrderStatusEnum })
  @IsEnum(OrderStatusEnum)
  status: OrderStatus;

  @ApiPropertyOptional({ example: 'Клиент отказался от заказа' })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  rejectionReason?: string;
}

export class AdminOrderStatusHistoryItem {
  status: OrderStatus;
  reason: string | null;
  changedAt: string;
}

export class AdminOrderItemViewModel {
  name: string;
  quantity: number;
  category: string;
  modifiers: string[];
}

export class AdminOrderViewModel {
  id: string;
  number: number | null;
  businessDate: string;
  customerName: string;
  customerPhone: string | null;
  deliveryType: 'delivery' | 'pickup';
  address: AddressFieldsDto | null;
  payment: 'cash' | 'card';
  comment: string;
  discountAmount: number;
  appliedPromotion: PromotionSource | null;
  gift: string | null;
  total: number;
  status: OrderStatus;
  rejectionReason: string | null;
  statusHistory: AdminOrderStatusHistoryItem[];
  sentToPresto: boolean;
  createdAt: string;
  etaMinutes: number;
  items: AdminOrderItemViewModel[];
}

