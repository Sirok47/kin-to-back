import { OrderEntity } from './entities/order.entity';
import { Repository } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class OrderQueryRepo {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly repo: Repository<OrderEntity>,
  ) {}

  async getOfUser(userId: string): Promise<OrderEntity[]> {
    return this.repo.find({
      where: { userId },
      relations: { nomenclature: { dish: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async getOne(orderId: string): Promise<OrderEntity | null> {
    return this.repo.findOne({
      where: { id: orderId },
      relations: { nomenclature: { dish: true } },
    });
  }
}
