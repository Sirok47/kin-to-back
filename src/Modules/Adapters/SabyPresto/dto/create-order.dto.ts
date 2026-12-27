import { OrderEntity } from '../../../Order/entities/order.entity';
import { formatToPrestoDate } from '../../../../Utils/dateHelpers';
import { OrderedDishEntity } from '../../../Order/entities/order.dish.entity';

export class PrestoCustomerDto {
  externalId?: string;
  name: string;
  patronymic?: string;
  lastname?: string;
  email?: string;
  phone: string;
}

export class PrestoModifierDto {
  //TODO ???
  /** Внутренний идентификатор модификатора */
  id: number;

  /** Идентификатор в иерархии */
  hierarchicalId: number;

  /** Количество позиций модификатора */
  count: number;

  /** Цена модификатора */
  cost?: number;

  /** Название блюда */
  name?: string;
}

export class PrestoNomenclatureDto {
  /**
   * Внешний идентификатор позиции.
   * Обязателен, если не указаны id и nomNumber.
   */
  externalId?: string;

  /**
   * Сквозной идентификатор внешней системы.
   * Обязателен, если не указаны externalId и nomNumber.
   */
  id?: number;

  /**
   * Идентификатор позиции в Saby.
   * Обязателен, если не указаны externalId и id.
   */
  nomNumber?: string;

  /** Количество позиций */
  count: number;

  /**
   * Цена за одну позицию.
   * Может отличаться от цены, установленной в Saby.
   */
  cost?: number;

  /** Наименование позиции */
  name?: string;

  /** Информация о модификаторах */
  modifiers?: PrestoModifierDto[];

  /** Идентификатор прайс-листа */
  priceListId: number;

  /** Указатель позиции в иерархии */
  hierarchicalId?: number;
}

export class PrestoDeliveryDto {
  /**
   * Признак самовывоза.
   * true — самовывоз, false — доставка.
   */
  isPickup: boolean = false;

  /**
   * Адрес доставки в формате JSON.
   * Обязателен при isPickup = false.
   */
  addressJSON?: string; //TODO https://link.saby.ru/page/kbase_entity/7fce61eb-e6ae-438c-90ac-20e4431aa6df?folderId=0369517b-b3d3-49ed-b2ca-6f5decc7a36f

  /** Количество приборов */
  persons?: number;

  /** Идентификатор района доставки */
  district?: number;

  /** Сумма, с которой нужна сдача */
  changeAmount?: number;

  /** Способ оплаты: card | online | cash */
  paymentType: 'card' | 'online' | 'cash';

  /**
   * URL, откуда поступил запрос.
   * Используется для online-оплаты.
   */
  shopURL?: string; //TODO

  /**
   * URL для перехода при успешной оплате.
   * Используется для online-оплаты.
   */
  successURL?: string;

  /**
   * URL для перехода при ошибке оплаты.
   * Используется для online-оплаты.
   */
  errorURL?: string;
}

export class CreatePrestoOrderDto {
  /**
   * Название продукта Saby.
   * Для доставки всегда указывается "delivery".
   */
  product = 'delivery' as const;

  /** Идентификатор точки продаж */
  pointId: number;

  /** Примечание к заказу */
  comment?: string;

  /** Информация о покупателе */
  customer: PrestoCustomerDto;

  /**
   * Дата и время готовности/доставки.
   * Формат: YYYY-MM-DD HH:mm:ss
   */
  datetime: string;

  /** Название ручной скидки в Saby */
  promocode?: string;

  /** Список позиций заказа */
  nomenclatures: PrestoNomenclatureDto[];

  /** Информация о доставке и оплате */
  delivery: PrestoDeliveryDto;

  static assembleOrder(order: OrderEntity): CreatePrestoOrderDto {
    const phone = order.user?.phoneNumber ?? order.guestPhone ?? '';
    const name =
      order.user?.userProfile?.name?.trim() || order.guestPhone || '';
    const isPickup = !order.address;
    const addressJSON = isPickup
      ? undefined
      : (order.accurateAddress ?? JSON.stringify(order.address));
    const readyAt =
      order.deliveryTimeLimit ??
      new Date(Date.now() + (order.etaMinutes ?? 0) * 60 * 1000);
    return {
      product: 'delivery',
      pointId: 172,
      comment: order.comment ?? undefined,
      customer: {
        externalId: order.user?.id,
        name,
        phone,
        lastname: name,
        patronymic: name,
        email: order.user?.userProfile?.email ?? undefined,
      },
      promocode: undefined,
      datetime: formatToPrestoDate(readyAt),
      delivery: {
        isPickup,
        addressJSON,
        persons: undefined,
        district: undefined,
        changeAmount:
          order.paymentMethod === 'cash'
            ? (order.changeAmount ?? undefined)
            : undefined,
        paymentType: order.paymentMethod === 'cash' ? 'cash' : 'card',
        shopURL: undefined,
      },
      nomenclatures: order.nomenclature.map(
        (item: OrderedDishEntity): PrestoNomenclatureDto => {
          const giftKey =
            item.kind === 'gift' ? (item.modifiers?.[0] ?? null) : null;
          return {
            externalId: item.dishId ?? item.id,
            id: undefined,
            nomNumber: (item.dish?.prestoId ?? 0).toString(),
            count: item.quantity,
            cost: item.unitPrice ?? 0,
            name:
              item.dish?.name ??
              (giftKey ? giftKey : item.kind === 'addon' ? 'Addon' : 'Item'),
            modifiers: [],
            priceListId: 0,
            hierarchicalId: item.dish?.prestoId ?? undefined,
          };
        },
      ),
    };
  }
}
