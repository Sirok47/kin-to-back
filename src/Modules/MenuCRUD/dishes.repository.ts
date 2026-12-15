import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DishEntity } from './dishes.entity';
import { OrderedDishEntity } from '../Order/entities/order.dish.entity';

@Injectable()
export class DishesRepository {
  constructor(
    @InjectRepository(DishEntity) private readonly repo: Repository<DishEntity>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async save(dish: DishEntity, manager?: EntityManager): Promise<DishEntity> {
    const repo = manager ? manager.getRepository(DishEntity) : this.repo;
    return repo.save(dish);
  }

  async getAllDishes(): Promise<DishEntity[]> {
    return this.repo.find();
  }

  async findById(id: string): Promise<DishEntity | null> {
    return this.repo.findOneBy({ id });
  }

  async softDelete(id: string, manager?: EntityManager): Promise<boolean> {
    const repo = manager ? manager.getRepository(DishEntity) : this.repo;
    const result = await repo.softDelete(id);
    return !!result.affected;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repo.delete(id);
    return !!result.affected;
  }

  async deleteAll(): Promise<void> {
    await this.repo.deleteAll();
  }

  async countOrderReferences(
    dishId: string,
    manager: EntityManager,
  ): Promise<number> {
    return manager
      .getRepository(OrderedDishEntity)
      .count({ where: { dishId } });
  }

  async transaction<T>(
    work: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    return this.dataSource.transaction(work);
  }
}
