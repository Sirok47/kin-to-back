import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { MenuService } from './menu.service';
import { DishEntity } from './dishes.entity';
import {
  activeStateInput,
  AdminMenuViewModel,
  dishId,
  DishInputModel,
  MenuViewModel,
} from './menu.dto';
import { DishesQueryRepo } from './dishes.queryRepo';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminAuthGuard } from '../../Middlewares/Guards/admin.guard';
import { uploadPhotoPipe } from '../../Middlewares/Pipes/uploadPhoto.pipe';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('Menu')
@Controller('menu')
export class MenuController {
  constructor(
    private readonly dishesQueryRepo: DishesQueryRepo,
    private readonly menuService: MenuService,
  ) {}

  @ApiResponse({
    status: 200,
    description: 'Возвращает объект с вложенным списком только активных блюд',
    type: MenuViewModel,
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async getMenu(): Promise<MenuViewModel> {
    return this.dishesQueryRepo.buildMenu();
  }

  @ApiResponse({
    status: 200,
    description: 'Возвращает объект с вложенным списком ВСЕХ блюд',
    type: MenuViewModel,
  })
  @ApiResponse({
    status: 401,
    description: 'Not admin',
  })
  @ApiBearerAuth()
  @UseGuards(AdminAuthGuard)
  @Get('all')
  @HttpCode(HttpStatus.OK)
  async getFullMenu(): Promise<AdminMenuViewModel> {
    return this.dishesQueryRepo.buildAdminMenu();
  }

  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: DishInputModel })
  @ApiResponse({
    status: 201,
    description: 'Возвращает ID нового блюда',
    type: String,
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
  async createDish(
    @Body() dish: DishInputModel,
    @UploadedFile(uploadPhotoPipe)
    image: Express.Multer.File,
  ): Promise<{ id: string }> {
    const createdDish: DishEntity = await this.menuService.addDishToMenu(
      dish,
      image,
    );
    return { id: createdDish.id };
  }

  @ApiParam({ name: 'id', type: String, description: 'Id изменяемого блюда' })
  @ApiQuery({
    name: 'status',
    required: true,
    type: Boolean,
    description: 'Новый статус для блюда по ID',
  })
  @ApiResponse({
    status: 204,
    description: 'Статус изменен',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input',
  })
  @ApiResponse({
    status: 404,
    description: 'Dish does not exist',
  })
  @ApiBearerAuth()
  @UseGuards(AdminAuthGuard)
  @Patch(':id/status')
  @HttpCode(HttpStatus.NO_CONTENT)
  async setStatus(
    @Param() { id }: dishId,
    @Query() { status }: activeStateInput,
  ): Promise<void> {
    await this.menuService.changeActiveState(id, status);
  }

  @ApiParam({ name: 'id', type: String, description: 'Id удаляемого блюда' })
  @ApiResponse({
    status: 204,
    description: 'Блюдо удалено',
  })
  @ApiResponse({
    status: 404,
    description: 'Dish does not exist',
  })
  @ApiBearerAuth()
  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param() { id }: dishId): Promise<void> {
    await this.menuService.removeDishFromMenu(id);
  }
}
