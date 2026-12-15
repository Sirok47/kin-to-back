import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DishesRepository } from './dishes.repository';
import { DishEntity } from './dishes.entity';
import { DishInputModel } from './menu.dto';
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

  async addDishToMenu(
    dish: DishInputModel,
    image: Express.Multer.File,
  ): Promise<DishEntity> {
    const fileName = `${image.originalname}-${Date.now()}.png`;

    const link: string = await this.imageStorage.upload(fileName, image.buffer);
    return this.repository.save(DishEntity.createEntry(dish, link));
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
      ? await this.imageStorage.upload(
          `${image.originalname}-${Date.now()}.png`,
          image.buffer,
        )
      : dish.imagePath;

    return this.repository.transaction(async (manager) => {
      const refsCount = await this.repository.countOrderReferences(id, manager);

      if (refsCount > 0) {
        await this.repository.softDelete(id, manager);
        const next = DishEntity.createEntry(merged, imagePath);
        next.isActive = dish.isActive;
        return this.repository.save(next, manager);
      }

      DishEntity.applyTo(dish, merged, imagePath);
      return this.repository.save(dish, manager);
    });
  }

  async changeActiveState(id: string, status: boolean): Promise<boolean> {
    const dish: DishEntity | null = await this.repository.findById(id);
    if (!dish) {
      throw new NotFoundException('Dish does not exist');
    }
    dish.setActiveState(status);
    return !!(await this.repository.save(dish));
  }
}
