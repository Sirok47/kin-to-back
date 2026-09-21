export class CustomerDto {
  blacklisted?: boolean;
  name?: string;
  phone: string;
}

export class ModifierDto {
  cost?: number;
  count?: number;
  name?: string;
  nomNumber?: string;
  nomenclature: number;
}

export class NomenclatureDto {
  cost?: number;
  count: number;
  externalId: string;
  modifiers?: ModifierDto[];
  name?: string;
  nomNumber: string;
  rowNumber?: number;
  totalPrice?: number;
  totalSum?: number;
}

export class DeliveryDto {
  address: string;
  addressJSON?: string;
  changeAmount?: number | null;
  courierId?: number | null;
  courierName?: string;
  district: number;
  externalId?: string | null;
  isPickup?: boolean;
  paymentType: number;
  persons?: string;
  recipient?: string;
}

export class CreateOrderResponseDto {
  resultCode: number;

  paymentRef?: string;
  orderNumber?: string;

  saleKey: string;
  externalId: string;
  message?: string | null;

  id: string;
  sale_id: number;
  key: string;

  number?: string;
  pointId: number;
  comment?: string;

  customer: CustomerDto;

  datetime?: string;

  nomenclatures: NomenclatureDto[];

  delivery: DeliveryDto;

  paymentType: number;

  totalPrice?: number;
  totalSum?: number;
  totalDiscount?: number | null;

  promoCode?: Record<string, unknown>;
  additionalFields?: Record<string, unknown>;
}
