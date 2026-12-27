import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class BannerInputModel {
  @ApiProperty({ example: 'Sale', description: 'Banner name' })
  @IsString()
  name: string;
}

export class BannerViewModel {
  @ApiProperty({ example: 3, description: 'Banner id' })
  id: number;

  @ApiProperty({ example: 'Sale', description: 'Banner name' })
  name: string;

  @ApiProperty({
    example: 'https://example.com/banner.webp',
    description: 'Banner image URL',
  })
  imageUrl: string;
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
