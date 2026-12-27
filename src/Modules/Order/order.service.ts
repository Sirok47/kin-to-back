import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DishEntity } from '../MenuCRUD/dishes.entity';
import { DishesRepository } from '../MenuCRUD/dishes.repository';
import { PrestoAdapter } from '../Adapters/SabyPresto/presto.adapter';
import {
  AdminOrderViewModel,
  CreateOrderRequestDto,
  OrderHistoryViewModel,
  OrderInputModel,
  OrderQuoteViewModel,
  OrderRequestDto,
  PromotionSource,
  UpdateOrderStatusRequestDto,
} from './entities/order.dto';
import { OrderEntity, OrderStatus } from './entities/order.entity';
import { OrderRepository } from './order.repository';
import { MenuResponseDto } from '../Adapters/SabyPresto/dto/get-menu.dto';
import { OrderStatusResponseDto } from '../Adapters/SabyPresto/dto/get-order-response.dto';
import { PrestoDishViewModel } from './dto/presto-menu-view.dto';
import { StatusService } from '../ServiceStatus/status.service';
import { OrderedDishEntity } from './entities/order.dish.entity';

type PricedItem = {
  dish: DishEntity;
  optionIds: number[];
  name: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  total: number;
};

type PricedAddon = {
  dish: DishEntity;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
};

@Injectable()
export class OrderService {
  private readonly addonCategories = new Set(['toppings', 'extras']);

  constructor(
    private readonly prestoService: PrestoAdapter,
    private readonly dishesRepository: DishesRepository,
    private readonly orderRepository: OrderRepository,
    private readonly statusService: StatusService,
  ) {}

  async getSalesPoint() {
    return await this.prestoService.getSalesPoint();
  }

  async getMenuService(): Promise<PrestoDishViewModel[]> {
    const menu: MenuResponseDto = await this.prestoService.getMenu();
    const result: PrestoDishViewModel[] = menu.items.map(
      (dish): PrestoDishViewModel => {
        return { id: dish.id, name: dish.name, cost: dish.cost };
      },
    );
    const dishes: DishEntity[] = await this.dishesRepository.getAllDishes();
    const prestoIds: number[] = dishes.map((dish: DishEntity) => dish.prestoId);
    return result.filter((dish: PrestoDishViewModel) => {
      return !prestoIds.includes(dish.id);
    });
  }

  async createOrder(
    orderInput: OrderInputModel,
    userId: string,
  ): Promise<OrderEntity> {
    const newOrder = await this.orderRepository.save(
      OrderEntity.createEntry(orderInput, userId),
    );
    return newOrder;
  }

  async sendToPresto(orderId: string, address: string) {
    const order = await this.orderRepository.getById(orderId);

    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.status !== 'new') {
      throw new BadRequestException('Order already accepted');
    }

    order.accurateAddress = address;
    order.prestoOrderId = await this.prestoService.createOrder(order);
    order.prestoSentAt = new Date();
    order.status = 'accepted';
    await this.orderRepository.save(order);
  }

  async getStatus(userId: string): Promise<OrderStatusResponseDto> {
    const order = await this.orderRepository.getActiveOfUser(userId);

    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (!order.prestoOrderId) {
      throw new BadRequestException('Order not in Presto yet');
    }

    return await this.prestoService.orderStatus([order.prestoOrderId]);
  }

  async getAdminOrders(): Promise<AdminOrderViewModel[]> {
    const orders = await this.orderRepository.getAdminOrders();
    return orders.map((order) => order.mapToAdminOrderViewModel());
  }

  async updateOrderStatus(
    orderId: string,
    input: UpdateOrderStatusRequestDto,
  ): Promise<AdminOrderViewModel> {
    if (input.status === 'rejected' && !input.rejectionReason?.trim()) {
      throw new BadRequestException(
        'rejectionReason is required for rejected status',
      );
    }

    const order = await this.orderRepository.transaction(async (manager) => {
      const locked = await this.orderRepository.getForUpdate(manager, orderId);
      if (!locked) {
        throw new NotFoundException(`Order with id ${orderId} not found`);
      }
      this.assertStatusTransition(locked.status, input.status);

      locked.status = input.status;
      locked.rejectionReason =
        input.status === 'rejected' ? input.rejectionReason!.trim() : null;
      if (
        locked.anonymizeOnFinish &&
        (input.status === 'closed' || input.status === 'rejected')
      ) {
        locked.anonymize();
      }
      await this.orderRepository.saveWithManager(manager, locked);
      await this.orderRepository.addStatusHistory(
        manager,
        orderId,
        input.status,
        locked.rejectionReason,
      );
      return this.orderRepository.getWithRelations(orderId, manager);
    });

    return order!.mapToAdminOrderViewModel();
  }

  async sendOrderToPresto(orderId: string): Promise<AdminOrderViewModel> {
    const order = await this.orderRepository.transaction(async (manager) => {
      const locked = await this.orderRepository.getForUpdate(manager, orderId);
      if (!locked) {
        throw new NotFoundException(`Order with id ${orderId} not found`);
      }
      const full = await this.orderRepository.getWithRelations(
        orderId,
        manager,
      );
      if (!full) {
        throw new NotFoundException(`Order with id ${orderId} not found`);
      }

      if (!full.prestoOrderId) {
        let prestoOrderId: string;
        try {
          prestoOrderId = await this.prestoService.createOrder(full);
        } catch {
          throw new BadGatewayException({
            code: 'PRESTO_UNAVAILABLE',
            message: 'Failed to send order to Presto',
          });
        }
        locked.prestoOrderId = prestoOrderId;
        locked.prestoSentAt = new Date();
        await this.orderRepository.saveWithManager(manager, locked);
        full.prestoOrderId = prestoOrderId;
        full.prestoSentAt = locked.prestoSentAt;
      }
      return full;
    });

    return order.mapToAdminOrderViewModel();
  }

  private assertStatusTransition(
    current: OrderStatus,
    next: OrderStatus,
  ): void {
    const forward: Partial<Record<OrderStatus, OrderStatus>> = {
      new: 'accepted',
      accepted: 'cooking',
      cooking: 'sent',
      sent: 'closed',
    };
    if (next === 'rejected') return;
    if (forward[current] !== next) {
      throw new ConflictException({
        code: 'INVALID_STATUS_TRANSITION',
        message: `Cannot change status from ${current} to ${next}`,
      });
    }
  }

  async quote(input: OrderRequestDto): Promise<OrderQuoteViewModel> {
    const priced = await this.priceRequest(input);
    const availablePromotions = this.getAvailablePromotions(input, priced.itemsTotal);
    const appliedPromotion = this.resolveAppliedPromotion(input, availablePromotions);
    const discountAmount = this.calculateDiscount(itemsTotalAfterAddons(priced), appliedPromotion);
    const deliveryPrice = this.getDeliveryPrice(input.deliveryType, input.address);
    const itemsTotal = priced.itemsTotal;
    const total = deliveryPrice === null ? null : Math.max(0, itemsTotal + priced.addonsTotal - discountAmount + deliveryPrice);

    return {
      items: priced.items.map((i) => ({
        dishId: i.dish.id,
        optionIds: i.optionIds,
        name: i.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        discountAmount: i.discountAmount,
        total: i.total,
      })),
      addons: priced.addons.map((a) => ({
        addonId: a.dish.id,
        name: a.name,
        quantity: a.quantity,
        unitPrice: a.unitPrice,
        total: a.total,
      })),
      itemsTotal,
      discountAmount,
      deliveryPrice,
      total,
      availablePromotions,
      appliedPromotion,
    };
  }

  async createOrderV2(
    input: CreateOrderRequestDto,
    userId: string | null,
    idempotencyKey: string,
  ): Promise<{ response: any; created: boolean }> {
    const existing = await this.orderRepository.getByIdempotencyKey(idempotencyKey);
    if (existing) {
      return { response: this.mapCreateOrderResponse(existing), created: false };
    }

    const site = await this.statusService.getStatus();
    if (!site.isActive) {
      throw new ConflictException({ code: 'SITE_DISABLED', message: 'Site is disabled' });
    }

    const quote = await this.quote(input);
    if (quote.deliveryPrice === null || quote.total === null) {
      throw new ConflictException({ code: 'DELIVERY_PRICE_UNKNOWN', message: 'Delivery price is unavailable' });
    }
    if (input.expectedTotal !== quote.total) {
      throw new ConflictException({ code: 'PRICE_CHANGED', message: 'Price changed', quote });
    }
    if (input.promotionSource && !quote.availablePromotions.includes(input.promotionSource)) {
      throw new ConflictException({ code: 'PROMOTION_UNAVAILABLE', message: 'Promotion unavailable' });
    }

    const priced = await this.priceRequest(input);
    const appliedPromotion = quote.appliedPromotion;
    const discountAmount = quote.discountAmount;
    const deliveryPrice = quote.deliveryPrice;
    const total = quote.total;

    const addressSnapshot = input.deliveryType === 'delivery' && input.address
      ? {
          locality: input.address.locality,
          street: input.address.street,
          house: input.address.house,
          apartment: input.address.apartment ?? '',
          entrance: input.address.entrance ?? '',
          floor: input.address.floor ?? '',
        }
      : null;

    const comment = this.composeComment(input.comment, input.paymentMethod, input.changeAmount ?? null);

    const result = await this.orderRepository.transaction(async (manager) => {
      const duplicate = await manager.getRepository(OrderEntity).findOne({
        where: { idempotencyKey },
        relations: { nomenclature: { dish: true } },
      });
      if (duplicate) return { order: duplicate, created: false };

      const order = new OrderEntity();
      order.userId = userId;
      order.guestPhone = userId ? null : input.customerPhone;
      order.status = 'new' as OrderStatus;
      order.address = addressSnapshot;
      order.comment = comment;
      order.changeAmount = input.paymentMethod === 'cash' ? (input.changeAmount ?? null) : null;
      order.paymentMethod = input.paymentMethod;
      order.discountAmount = discountAmount;
      order.deliveryPrice = deliveryPrice;
      order.total = total;
      order.isBirthday = input.isBirthday;
      order.isOrganization = input.isOrganization;
      order.appliedPromotion = appliedPromotion;
      order.giftKey = input.giftKey;
      order.idempotencyKey = idempotencyKey;
      order.nomenclature = [
        ...priced.items.map((i) => this.toOrderedDish(i, 'dish')),
        ...priced.addons.map((a) => this.toOrderedDish(a, 'addon')),
      ];
      if (input.giftKey) {
        order.nomenclature.push(this.toGiftDish(input.giftKey));
      }

      const businessDate = order.getBusinessDate();
      order.number = await this.orderRepository.nextOrderNumber(manager, businessDate);

      const saved = await this.orderRepository.saveWithManager(manager, order);
      await this.orderRepository.addStatusHistory(manager, saved.id, 'new', null);
      const full = await manager.getRepository(OrderEntity).findOneOrFail({
        where: { id: saved.id },
        relations: { nomenclature: { dish: true } },
      });
      return { order: full, created: true };
    });

    return { response: this.mapCreateOrderResponse(result.order), created: result.created };
  }

  private mapCreateOrderResponse(order: OrderEntity) {
    return {
      id: order.id,
      number: order.number,
      businessDate: order.getBusinessDate(),
      total: order.total,
      status: order.status,
      createdAt:
        order.createdAt instanceof Date
          ? order.createdAt.toISOString()
          : new Date(order.createdAt).toISOString(),
    };
  }

  private toOrderedDish(
    item: PricedItem | PricedAddon,
    kind: 'dish' | 'addon',
  ): OrderedDishEntity {
    const row = new OrderedDishEntity();
    row.kind = kind;
    row.dishId = item.dish.id;
    row.quantity = item.quantity;
    row.unitPrice = item.unitPrice;
    row.discountAmount = kind === 'dish' ? (item as PricedItem).discountAmount : 0;
    row.total = item.total;
    row.optionIds = kind === 'dish' ? (item as PricedItem).optionIds : [];
    row.modifiers = kind === 'dish' ? this.buildModifiers(item as PricedItem) : [];
    return row;
  }

  private toGiftDish(giftKey: string): OrderedDishEntity {
    const row = new OrderedDishEntity();
    row.kind = 'gift';
    row.dishId = null;
    row.quantity = 1;
    row.unitPrice = 0;
    row.discountAmount = 0;
    row.total = 0;
    row.optionIds = [];
    row.modifiers = [giftKey];
    row.dish = null;
    return row;
  }

  private buildModifiers(item: PricedItem): string[] {
    if (!item.optionIds.length) return [];
    const names: string[] = [];
    for (const group of item.dish.choiceGroups ?? []) {
      for (const option of group.options ?? []) {
        if (item.optionIds.includes(option.id)) names.push(option.name);
      }
    }
    return names;
  }

  private composeComment(comment: string, paymentMethod: string, changeAmount: number | null): string {
    const base = (comment ?? '').trim();
    if (paymentMethod === 'cash' && changeAmount && changeAmount > 0) {
      const prefix = `Нужна сдача с ${changeAmount}`;
      return base ? `${prefix}\n${base}` : prefix;
    }
    return base;
  }

  private getDeliveryPrice(
    deliveryType: 'delivery' | 'pickup',
    address: OrderRequestDto['address'],
  ): number | null {
    // TODO: replace with Presto delivery zone/price lookup.
    void address;
    if (deliveryType === 'pickup') return 0;
    return 0;
  }

  private getAvailablePromotions(input: OrderRequestDto, itemsTotal: number): PromotionSource[] {
    const promos: PromotionSource[] = [];
    if (input.isBirthday) promos.push('birthday');
    if (input.isOrganization) promos.push('organization');
    if (itemsTotal >= 3000) promos.push('order-tier');
    if (input.deliveryType === 'pickup') promos.push('pickup-lemonade');
    return promos;
  }

  private resolveAppliedPromotion(
    input: OrderRequestDto,
    available: PromotionSource[],
  ): PromotionSource | null {
    if (!input.promotionSource) return null;
    return available.includes(input.promotionSource) ? input.promotionSource : null;
  }

  private calculateDiscount(_itemsTotal: number, _promotion: PromotionSource | null): number {
    // Promotion engine is out of Phase 6 scope; keep deterministic total calculation.
    return 0;
  }

  private async priceRequest(input: OrderRequestDto): Promise<{
    items: PricedItem[];
    addons: PricedAddon[];
    itemsTotal: number;
    addonsTotal: number;
  }> {
    const dishIds = [...new Set(input.items.map((i) => i.dishId))];
    const addonIds = [...new Set(input.addons.map((a) => a.addonId))];
    const dishes = await this.dishesRepository.findActiveByIds(dishIds);
    const addons = addonIds.length > 0 ? await this.dishesRepository.findActiveByIds(addonIds) : [];

    const dishMap = new Map(dishes.map((d) => [d.id, d]));
    const addonMap = new Map(addons.map((d) => [d.id, d]));

    for (const item of input.items) {
      const dish = dishMap.get(item.dishId);
      if (!dish) {
        throw new ConflictException({ code: 'DISH_UNAVAILABLE', message: `Dish ${item.dishId} is unavailable` });
      }
    }
    for (const addon of input.addons) {
      const dish = addonMap.get(addon.addonId);
      if (!dish) {
        throw new ConflictException({ code: 'DISH_UNAVAILABLE', message: `Addon ${addon.addonId} is unavailable` });
      }
      if (!this.addonCategories.has(dish.categoryId)) {
        throw new BadRequestException(`Dish ${addon.addonId} is not an addon`);
      }
    }

    const items = input.items.map((item) => this.priceItem(dishMap.get(item.dishId)!, item.optionIds ?? [], item.quantity));
    const pricedAddons = input.addons.map((addon) => {
      const dish = addonMap.get(addon.addonId)!;
      return {
        dish,
        name: dish.name,
        quantity: addon.quantity,
        unitPrice: dish.price,
        total: dish.price * addon.quantity,
      } satisfies PricedAddon;
    });

    const itemsTotal = items.reduce((sum, i) => sum + i.total, 0);
    const addonsTotal = pricedAddons.reduce((sum, a) => sum + a.total, 0);
    return { items, addons: pricedAddons, itemsTotal, addonsTotal };
  }

  private priceItem(dish: DishEntity, optionIds: number[], quantity: number): PricedItem {
    const uniqueOptionIds = [...new Set(optionIds ?? [])];
    const groups = (dish.choiceGroups ?? []).slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    const allowedOptionIds = new Set<number>();
    let optionDelta = 0;
    const selectedNames: string[] = [];

    for (const group of groups) {
      const groupOptionIds = new Set((group.options ?? []).map((o) => o.id));
      for (const option of group.options ?? []) {
        allowedOptionIds.add(option.id);
      }
      const selectedInGroup = uniqueOptionIds.filter((id) => groupOptionIds.has(id));
      if (selectedInGroup.length < group.minSelected || selectedInGroup.length > group.maxSelected) {
        throw new BadRequestException(`Invalid option selection for group ${group.id}`);
      }
      for (const option of (group.options ?? [])) {
        if (selectedInGroup.includes(option.id)) {
          optionDelta += option.priceDelta ?? 0;
          selectedNames.push(option.name);
        }
      }
    }

    for (const optionId of uniqueOptionIds) {
      if (!allowedOptionIds.has(optionId)) {
        throw new BadRequestException(`Option ${optionId} does not belong to dish ${dish.id}`);
      }
    }

    const unitPrice = dish.price + optionDelta;
    const baseName = selectedNames.length > 0 ? `${dish.name} (${selectedNames.join(', ')})` : dish.name;
    return {
      dish,
      optionIds: uniqueOptionIds,
      name: baseName,
      quantity,
      unitPrice,
      discountAmount: 0,
      total: unitPrice * quantity,
    };
  }
}

function itemsTotalAfterAddons(priced: { itemsTotal: number; addonsTotal: number }): number {
  return priced.itemsTotal + priced.addonsTotal;
}
