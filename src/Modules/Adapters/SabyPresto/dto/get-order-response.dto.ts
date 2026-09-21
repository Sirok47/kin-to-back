export enum OrderState {
  Unconfirmed = 10,
  New = 11,
  ConfirmedByRestaurant = 21,

  DeliveryCanceled = 42,

  AcceptedForWork = 70,
  AssemblingByRestaurant = 81,

  HandedToDelivery = 90,
  ReadyForPickup = 91,

  Delivered = 100,
  Paid = 140,

  Closed = 200,
  Deleted = 220,
}

export enum OrderPayState {
  NotPaid = 0,

  FullPrepayment = 10,
  Prepayment = 30,

  CreditShipment = 50,

  FullSettlement = 200,
}

export enum ProductState {
  New = 2000,
  Accepted = 2001,
  InProgress = 2002,
  Assembling = 2003,

  OutForDelivery = 2004,
  ReadyForPickup = 2005,

  Unassigned = 2006,
  WaitingForCourier = 2007,

  Canceled = 2998,
  Delivered = 2999,
}

export class PaymentDto {
  amount?: number;
  paymentType?: string;
  isClosed?: boolean;
  errorMessage?: string;
}

export class OrderStatusResponseDto {
  state: OrderState;
  payState: OrderPayState;
  payments?: PaymentDto[];
  productState: ProductState;
}
