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
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { MenuService } from './menu.service';
import { DishEntity } from './dishes.entity';
import {
  AdminDishViewModel,
  AdminMenuViewModel,
  dishId,
  DishInputModel,
  MenuViewModel,
  UpdateDishStatusInput,
} from './menu.dto';
import { DishesQueryRepo } from './dishes.queryRepo';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminAuthGuard } from '../../Middlewares/Guards/admin.guard';
import {
  uploadPhotoPipe,
  uploadPhotoPipeOptional,
} from '../../Middlewares/Pipes/uploadPhoto.pipe';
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
    description: 'Created dish',
    type: AdminDishViewModel,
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
  ): Promise<AdminDishViewModel> {
    const createdDish: DishEntity = await this.menuService.addDishToMenu(
      dish,
      image,
    );
    return createdDish.mapToAdminViewModel();
  }

  @ApiParam({ name: 'id', type: String, description: 'Dish id' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: DishInputModel })
  @ApiResponse({
    status: 200,
    description: 'Updated dish',
    type: AdminDishViewModel,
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
  @UseInterceptors(FileInterceptor('file'))
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async updateDish(
    @Param() { id }: dishId,
    @Body() dish: DishInputModel,
    @UploadedFile(uploadPhotoPipeOptional)
    image?: Express.Multer.File,
  ): Promise<AdminDishViewModel> {
    const updated = await this.menuService.updateDish(id, dish, image);
    return updated.mapToAdminViewModel();
  }

  @ApiParam({ name: 'id', type: String, description: 'Dish id' })
  @ApiBody({ type: UpdateDishStatusInput })
  @ApiResponse({
    status: 200,
    description: 'Updated dish',
    type: AdminDishViewModel,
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
  @HttpCode(HttpStatus.OK)
  async setStatus(
    @Param() { id }: dishId,
    @Body() { isActive }: UpdateDishStatusInput,
  ): Promise<AdminDishViewModel> {
    const dish = await this.menuService.changeActiveState(id, isActive);
    return dish.mapToAdminViewModel();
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
