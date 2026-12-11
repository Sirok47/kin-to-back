import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DishEntity } from '../MenuCRUD/dishes.entity';
import { DishesRepository } from '../MenuCRUD/dishes.repository';
import { PrestoAdapter } from '../Adapters/SabyPresto/presto.adapter';
import { OrderInputModel } from './entities/order.dto';
import { OrderEntity } from './entities/order.entity';
import { OrderRepository } from './order.repository';
import { MenuResponseDto } from '../Adapters/SabyPresto/dto/get-menu.dto';
import { OrderStatusResponseDto } from '../Adapters/SabyPresto/dto/get-order-response.dto';
import { PrestoDishViewModel } from './dto/presto-menu-view.dto';

@Injectable()
export class OrderService {
  constructor(
    private readonly prestoService: PrestoAdapter,
    private readonly dishesRepository: DishesRepository,
    private readonly orderRepository: OrderRepository,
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
}
