import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BannerViewModel } from './banner.dto';
import type { ImageStorage } from '../Adapters/ImageStorage/image-storage.interface';

@Entity({ name: 'Banners' })
export class BannerEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column('varchar', { length: 100 })
  name: string;

  @Column('varchar', { length: 500 })
  imageLink: string;

  @CreateDateColumn()
  createdAt: Date;

  static createEntity(name: string, link: string): BannerEntity {
    const banner = new this();

    banner.name = name;
    banner.imageLink = link;

    return banner;
  }

  mapToViewModel(imageStorage: ImageStorage): BannerViewModel {
    return {
      id: this.id,
      name: this.name,
      bannerLink: imageStorage.getLink(this.imageLink),
    };
  }
}
