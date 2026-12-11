import { Inject, Injectable } from '@nestjs/common';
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
    @Inject(IMAGE_STORAGE)
    private readonly imageStorage: ImageStorage,
    @InjectRepository(DishEntity) private readonly repo: Repository<DishEntity>,
  ) {}

  async buildMenu(): Promise<MenuViewModel | AdminMenuViewModel> {
    const menu: MenuViewModel = {
      dishes: [],
    };
    let qb = this.repo.createQueryBuilder('d');

    qb = qb.where('d."isActive" = true');

    const result: DishEntity[] = await qb.getMany();
    for (const dish of result) {
      dish.imagePath = this.imageStorage.getLink(dish.imagePath);
      menu.dishes.push(dish.mapToViewModel());
    }

    return menu;
  }

  async buildAdminMenu(): Promise<AdminMenuViewModel> {
    const menu: AdminMenuViewModel = {
      dishes: [],
    };
    const qb = this.repo.createQueryBuilder('d');
    const result: DishEntity[] = await qb.getMany();
    for (const dish of result) {
      dish.imagePath = this.imageStorage.getLink(dish.imagePath);
      menu.dishes.push(dish.mapToAdminViewModel());
    }

    return menu;
  }
}
