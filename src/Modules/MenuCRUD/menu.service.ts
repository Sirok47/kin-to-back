import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DishesRepository } from './dishes.repository';
import { DishChoiceGroupEntity, DishChoiceOptionEntity, DishEntity } from './dishes.entity';
import { DishChoiceGroupInputModel, DishInputModel } from './menu.dto';
import {
  IMAGE_STORAGE,
  type ImageStorage,
} from '../Adapters/ImageStorage/image-storage.interface';

@Injectable()
export class MenuService {
  constructor(
    @Inject(IMAGE_STORAGE)
    private readonly imageStorage: ImageStorage,
    private readonly repository: DishesRepository,
  ) {}

  private buildImageName(image: Express.Multer.File): string {
    const extByMime: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
    };
    const ext = extByMime[image.mimetype] ?? '.png';
    return `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
  }

  private buildChoiceGroups(
    dishId: string,
    groups: DishChoiceGroupInputModel[] = [],
  ): DishChoiceGroupEntity[] {
    return groups.map((group, groupIndex) => {
      if (group.maxSelected < group.minSelected) {
        throw new BadRequestException('maxSelected must be >= minSelected');
      }
      const entity = new DishChoiceGroupEntity();
      entity.dishId = dishId;
      entity.kind = group.kind ?? null;
      entity.title = group.title;
      entity.minSelected = group.minSelected;
      entity.maxSelected = group.maxSelected;
      entity.position = groupIndex;
      entity.options = (group.options ?? []).map((option, optionIndex) => {
        const o = new DishChoiceOptionEntity();
        o.groupId = 0;
        o.name = option.name;
        o.priceDelta = option.priceDelta ?? 0;
        o.dishName = option.dishName ?? null;
        o.prestoHierarchicalId = option.prestoHierarchicalId ?? null;
        o.position = optionIndex;
        return o;
      });
      return entity;
    });
  }

  async addDishToMenu(
    dish: DishInputModel,
    image: Express.Multer.File,
  ): Promise<DishEntity> {
    const link: string = await this.imageStorage.upload(
      this.buildImageName(image),
      image.buffer,
    );
    const saved = await this.repository.transaction(async (manager) => {
      const created = await this.repository.save(
        DishEntity.createEntry(dish, link),
        manager,
      );
      const groups = this.buildChoiceGroups(created.id, dish.choiceGroups ?? []);
      if (groups.length > 0) {
        await this.repository.replaceChoiceGroups(created.id, groups, manager);
      }
      return created;
    });
    return (await this.repository.findById(saved.id)) ?? saved;
  }

  async removeDishFromMenu(id: string): Promise<boolean> {
    const dish: DishEntity | null = await this.repository.findById(id);
    if (!dish) {
      throw new NotFoundException('Dish does not exist');
    }
    return this.repository.softDelete(id);
  }

  async updateDish(
    id: string,
    input: DishInputModel,
    image?: Express.Multer.File,
  ): Promise<DishEntity> {
    const dish = await this.repository.findById(id);
    if (!dish) {
      throw new NotFoundException('Dish does not exist');
    }

    const merged: DishInputModel = { ...DishEntity.toInput(dish), ...input };
    const imagePath = image
      ? await this.imageStorage.upload(this.buildImageName(image), image.buffer)
      : dish.imagePath;
    const groups = this.buildChoiceGroups(id, merged.choiceGroups ?? []);

    const saved = await this.repository.transaction(async (manager) => {
      const refsCount = await this.repository.countOrderReferences(id, manager);

      if (refsCount > 0) {
        await this.repository.softDelete(id, manager);
        const next = DishEntity.createEntry(merged, imagePath);
        next.isActive = dish.isActive;
        const created = await this.repository.save(next, manager);
        await this.repository.replaceChoiceGroups(created.id, this.buildChoiceGroups(created.id, merged.choiceGroups ?? []), manager);
        return created;
      }

      DishEntity.applyTo(dish, merged, imagePath);
      const updated = await this.repository.save(dish, manager);
      await this.repository.replaceChoiceGroups(updated.id, groups, manager);
      return updated;
    });

    return (await this.repository.findById(saved.id)) ?? saved;
  }

  async changeActiveState(id: string, status: boolean): Promise<DishEntity> {
    const dish: DishEntity | null = await this.repository.findById(id);
    if (!dish) {
      throw new NotFoundException('Dish does not exist');
    }
    dish.setActiveState(status);
    await this.repository.save(dish);
    return (await this.repository.findById(id)) ?? dish;
  }
}
