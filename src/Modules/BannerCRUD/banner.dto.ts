import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class BannerInputModel {
  @ApiProperty({
    example: 'Акция',
    description: 'Название баннера',
  })
  @IsString()
  name: string;

  // @ApiProperty({
  //   example: 'data:image/jpeg;base64,...',
  //   description: 'Картинка баннера в base64!',
  // })
  // @IsString()
  // banner: string;
}

export class BannerViewModel {
  @ApiProperty({
    example: 3,
    description: 'ID баннера',
  })
  id: number;

  @ApiProperty({
    example: 'Акция',
    description: 'Название баннера',
  })
  name: string;

  @ApiProperty({
    example:
      'https://msbgqrxjlaikpywovuvj.storage.supabase.co/storage/v1/object/public/Kin-to_stash/1764265127824.png',
    description: 'Ссылка на облако с картинкой баннера',
  })
  bannerLink: string;
}

export class BannerResponse {
  @ApiProperty({ type: [BannerViewModel] })
  items: BannerViewModel[];
}

export class bannerId {
  @Type(() => Number)
  @IsNumber()
  id: number;
}

export class BannerId {
  @ApiProperty({
    example: 3,
    description: 'ID баннера',
  })
  id: number;
}
