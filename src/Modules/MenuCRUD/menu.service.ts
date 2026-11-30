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
    await this.imageStorage.delete(dish.imageLink);
    return this.repository.delete(id);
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
