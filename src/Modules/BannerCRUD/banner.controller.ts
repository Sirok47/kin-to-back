import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AdminAuthGuard } from '../../Middlewares/Guards/admin.guard';
import {
  bannerId,
  BannerInputModel,
  BannerResponse,
  BannerViewModel,
} from './banner.dto';
import { BannerService } from './banner.service';
import { BannerEntity } from './banner.entity';
import { uploadPhotoPipe } from '../../Middlewares/Pipes/uploadPhoto.pipe';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  IMAGE_STORAGE,
  type ImageStorage,
} from '../Adapters/ImageStorage/image-storage.interface';

@ApiTags('Banners')
@Controller('banner')
export class BannerController {
  constructor(
    private readonly bannerService: BannerService,
    @Inject(IMAGE_STORAGE)
    private readonly imageStorage: ImageStorage,
  ) {}

  @ApiResponse({
    status: 200,
    description: 'Возвращает объект с вложенным списком ссылок на баннеры',
    type: BannerResponse,
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async getAll(): Promise<BannerResponse> {
    const banners: BannerEntity[] = await this.bannerService.getAllBanners();
    return {
      items: banners.map((banner) => banner.mapToViewModel(this.imageStorage)),
    };
  }
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: BannerInputModel })
  @ApiResponse({
    status: 201,
    description: 'Created banner',
    type: BannerViewModel,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input',
  })
  @ApiBearerAuth()
  @UseGuards(AdminAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createBanner(
    @Body() { name }: BannerInputModel,
    @UploadedFile(uploadPhotoPipe)
    banner: Express.Multer.File,
  ): Promise<BannerViewModel> {
    const createdBanner: BannerEntity = await this.bannerService.addBanner(
      name,
      banner,
    );
    return createdBanner.mapToViewModel(this.imageStorage);
  }

  @ApiResponse({
    status: 204,
    description: 'Баннер удален',
  })
  @ApiResponse({
    status: 404,
    description: 'Banner does not exist',
  })
  @ApiBearerAuth()
  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param() { id }: bannerId): Promise<void> {
    await this.bannerService.removeBanner(id);
  }
}
