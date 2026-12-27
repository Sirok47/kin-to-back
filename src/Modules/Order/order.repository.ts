import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { OrderEntity } from './entities/order.entity';
import { OrderStatusHistoryEntity } from './entities/order-status-history.entity';
import { OrderCounterEntity } from './entities/order-counter.entity';

@Injectable()
export class OrderRepository {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly repo: Repository<OrderEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async save(order: OrderEntity): Promise<OrderEntity> {
    return this.repo.save(order);
  }

  async getById(id: string): Promise<OrderEntity | null> {
    return this.repo.findOne({
      where: { id },
      relations: {
        nomenclature: { dish: true },
        user: true,
      },
    });
  }

  async getAdminOrders(): Promise<OrderEntity[]> {
    return this.repo.find({
      relations: {
        nomenclature: { dish: true },
        statusHistory: true,
        user: { userProfile: true },
      },
      order: { createdAt: 'DESC' },
    });
  }

  async getForUpdate(
    manager: EntityManager,
    orderId: string,
  ): Promise<OrderEntity | null> {
    return manager.getRepository(OrderEntity).findOne({
      where: { id: orderId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  async getWithRelations(
    orderId: string,
    manager?: EntityManager,
  ): Promise<OrderEntity | null> {
    const repo = manager ? manager.getRepository(OrderEntity) : this.repo;
    return repo.findOne({
      where: { id: orderId },
      relations: {
        nomenclature: { dish: true },
        statusHistory: true,
        user: { userProfile: true },
      },
    });
  }

  async getByIdempotencyKey(key: string): Promise<OrderEntity | null> {
    return this.repo.findOne({
      where: { idempotencyKey: key },
      relations: { nomenclature: { dish: true } },
    });
  }

  async getActiveOfUser(userId: string): Promise<OrderEntity | null> {
    return this.repo.findOne({
      where: { userId, status: In(['new', 'accepted', 'cooking', 'sent']) },
      relations: {
        nomenclature: { dish: true },
        user: true,
      },
    });
  }

  async transaction<T>(work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(work);
  }

  async nextOrderNumber(
    manager: EntityManager,
    businessDate: string,
  ): Promise<number> {
    const repo = manager.getRepository(OrderCounterEntity);
    const existing = await repo.findOne({
      where: { businessDate },
      lock: { mode: 'pessimistic_write' },
    });
    if (existing) {
      existing.lastNumber += 1;
      await repo.save(existing);
      return existing.lastNumber;
    }
    const created = repo.create({ businessDate, lastNumber: 1 });
    await repo.save(created);
    return created.lastNumber;
  }

  async addStatusHistory(
    manager: EntityManager,
    orderId: string,
    status: OrderEntity['status'],
    reason: string | null = null,
  ): Promise<void> {
    const repo = manager.getRepository(OrderStatusHistoryEntity);
    await repo.save(
      repo.create({
        orderId,
        status,
        reason,
      }),
    );
  }

  async saveWithManager(manager: EntityManager, order: OrderEntity): Promise<OrderEntity> {
    return manager.getRepository(OrderEntity).save(order);
  }
}
