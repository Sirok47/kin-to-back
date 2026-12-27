import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import {
  DishChoiceGroupEntity,
  DishChoiceOptionEntity,
  DishEntity,
} from './dishes.entity';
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
    return this.repo.findOne({ where: { id }, relations: { choiceGroups: { options: true } } });
  }

  async findActiveByIds(ids: string[]): Promise<DishEntity[]> {
    if (ids.length === 0) return [];
    return this.repo
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.choiceGroups', 'g')
      .leftJoinAndSelect('g.options', 'o')
      .where('d.id IN (:...ids)', { ids })
      .andWhere('d."isActive" = true')
      .orderBy('g.position', 'ASC')
      .addOrderBy('o.position', 'ASC')
      .getMany();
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

  async replaceChoiceGroups(
    dishId: string,
    groups: DishChoiceGroupEntity[],
    manager: EntityManager,
  ): Promise<void> {
    const groupRepo = manager.getRepository(DishChoiceGroupEntity);
    const optionRepo = manager.getRepository(DishChoiceOptionEntity);
    const existing = await groupRepo.find({ where: { dishId } });
    if (existing.length > 0) {
      const groupIds = existing.map((g) => g.id);
      await optionRepo.createQueryBuilder().delete().where('"groupId" IN (:...groupIds)', { groupIds }).execute();
      await groupRepo.delete({ dishId });
    }
    for (const group of groups) {
      const savedGroup = await groupRepo.save(groupRepo.create({
        dishId,
        kind: group.kind ?? null,
        title: group.title,
        minSelected: group.minSelected,
        maxSelected: group.maxSelected,
        position: group.position,
      }));
      for (const option of group.options ?? []) {
        await optionRepo.save(optionRepo.create({
          groupId: savedGroup.id,
          name: option.name,
          priceDelta: option.priceDelta ?? 0,
          dishName: option.dishName ?? null,
          prestoHierarchicalId: option.prestoHierarchicalId ?? null,
          position: option.position,
        }));
      }
    }
  }
}
