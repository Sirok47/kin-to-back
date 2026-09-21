import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { OrderEntity } from './entities/order.entity';
import { Repository } from 'typeorm';

@Injectable()
export class OrderRepository {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly repo: Repository<OrderEntity>,
  ) {}

  async save(session: OrderEntity): Promise<OrderEntity> {
    return this.repo.save(session);
  }

  async getById(id: string): Promise<OrderEntity | null> {
    return this.repo.findOne({
      where: { id },
      relations: {
        payment: true,
        nomenclature: true,
        user: true,
      },
    });
  }
}
