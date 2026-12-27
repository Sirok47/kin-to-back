import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DishEntity } from './dishes.entity';
import { Repository } from 'typeorm';
import { AdminMenuViewModel, MenuViewModel } from './menu.dto';
import {
  IMAGE_STORAGE,
  type ImageStorage,
} from '../Adapters/ImageStorage/image-storage.interface';

@Injectable()
export class DishesQueryRepo {
  constructor(
    @Optional()
    @Inject(IMAGE_STORAGE)
    private readonly imageStorage: ImageStorage | undefined,
    @InjectRepository(DishEntity) private readonly repo: Repository<DishEntity>,
  ) {}

  async buildMenu(): Promise<MenuViewModel> {
    const menu: MenuViewModel = { dishes: [] };
    const result: DishEntity[] = await this.repo.find({
      where: { isActive: true },
      relations: { choiceGroups: { options: true } },
      order: { name: 'ASC' },
    });
    for (const dish of result) {
      dish.imagePath = this.imageStorage ? this.imageStorage.getLink(dish.imagePath) : dish.imagePath;
      menu.dishes.push(dish.mapToViewModel());
    }

    return menu;
  }

  async buildAdminMenu(): Promise<AdminMenuViewModel> {
    const menu: AdminMenuViewModel = { dishes: [] };
    const result: DishEntity[] = await this.repo.find({
      relations: { choiceGroups: { options: true } },
      order: { name: 'ASC' },
    });
    for (const dish of result) {
      dish.imagePath = this.imageStorage ? this.imageStorage.getLink(dish.imagePath) : dish.imagePath;
      menu.dishes.push(dish.mapToAdminViewModel());
    }

    return menu;
  }
}
