import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { BannerViewModel } from './banner.dto';

@Entity({ name: 'Banners' })
export class BannerEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column('varchar', { length: 100 })
  name: string;

  @Column('varchar', { length: 500 })
  imageLink: string;

  static createEntity(name: string, link: string): BannerEntity {
    const banner = new this();

    banner.name = name;
    banner.imageLink = link;

    return banner;
  }

  mapToViewModel(): BannerViewModel {
    return {
      id: this.id,
      name: this.name,
      bannerLink: this.imageLink,
    };
  }
}
