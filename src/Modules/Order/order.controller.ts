import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { OrderInputModel, OrderViewModel } from './entities/order.dto';
import { UserAuthGuard } from '../../Middlewares/Guards/accessToken.guard';
import { PrestoAdapter } from '../Adapters/SabyPresto/presto.adapter';
import { AdminAuthGuard } from '../../Middlewares/Guards/admin.guard';
import { ThrottlerGuard } from '@nestjs/throttler';
import { OrderQueryRepo } from './order.queryRepo';
import { OrderEntity } from './entities/order.entity';
import { PrestoDishViewModel } from './dto/presto-menu-view.dto';
import { ApiQuery, ApiResponse } from '@nestjs/swagger';
import { OrderStatusResponseDto } from '../Adapters/SabyPresto/dto/get-order-response.dto';

@Controller('order')
export class OrderController {
  constructor(
    private readonly prestoService: PrestoAdapter,
    private readonly orderService: OrderService,
    private readonly queryRepo: OrderQueryRepo,
  ) {}

  @Get()
  async getHello(): Promise<any> {
    return this.orderService.getSalesPoint();
  }

  @ApiResponse({
    status: 200,
    description: 'Возвращает массив блюд из Presto, еще не добавленных в меню.',
    type: PrestoDishViewModel,
  })
  @UseGuards()
  @Get('menu')
  @UseGuards(ThrottlerGuard)
  async getMenu(): Promise<PrestoDishViewModel[]> {
    return this.orderService.getMenuService();
  }

  @Get('my')
  @UseGuards(UserAuthGuard)
  async getMyOrders(
    @Param('userId') userId: string,
  ): Promise<OrderViewModel[]> {
    const result: OrderEntity[] = await this.queryRepo.getOfUser(userId);
    return result.map((item: OrderEntity) => item.mapToViewModel());
  }

  @Get(':id')
  @UseGuards(AdminAuthGuard)
  async getOrder(@Param('id') id: string): Promise<OrderViewModel> {
    const result: OrderEntity | null = await this.queryRepo.getOne(id);
    if (!result) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }
    return result.mapToViewModel();
  }

  @ApiQuery({
    name: 'addr',
    description: 'Адрес для уточнения',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Попытка уточнить адрес. Не знаю что оно вернет.',
  })
  @Get('address/:addr')
  @UseGuards(AdminAuthGuard)
  async specifyAddress(@Param('addr') addr: string): Promise<any> {
    return this.prestoService.specifyAddress(addr);
  }

  @Post()
  @UseGuards(UserAuthGuard)
  async makeOrder(
    @Param('userId') userId: string,
    @Body() orderInput: OrderInputModel,
  ): Promise<OrderViewModel> {
    return (
      await this.orderService.createOrder(orderInput, userId)
    ).mapToViewModel();
  }

  @Get('status')
  @UseGuards(UserAuthGuard)
  async getCurrentOrderStatus(
    @Param('userId') userId: string,
  ): Promise<OrderStatusResponseDto> {
    return this.orderService.getStatus(userId);
  }
}
