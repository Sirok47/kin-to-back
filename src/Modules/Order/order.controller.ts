import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { OrderService } from './order.service';
import {
  AdminOrderViewModel,
  CreateOrderRequestDto,
  OrderHistoryResponse,
  OrderInputModel,
  OrderQuoteViewModel,
  OrderRequestDto,
  OrderViewModel,
  UpdateOrderStatusRequestDto,
} from './entities/order.dto';
import { UserAuthGuard } from '../../Middlewares/Guards/accessToken.guard';
import { PrestoAdapter } from '../Adapters/SabyPresto/presto.adapter';
import { AdminAuthGuard } from '../../Middlewares/Guards/admin.guard';
import { ThrottlerGuard } from '@nestjs/throttler';
import { OrderQueryRepo } from './order.queryRepo';
import { OrderEntity } from './entities/order.entity';
import { PrestoDishViewModel } from './dto/presto-menu-view.dto';
import { ApiBearerAuth, ApiHeader, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { OrderStatusResponseDto } from '../Adapters/SabyPresto/dto/get-order-response.dto';
import { OptionalUserAuthGuard } from '../../Middlewares/Guards/optional-accessToken.guard';
import type { Request, Response } from 'express';

@ApiTags('Orders')
@Controller()
export class OrderController {
  constructor(
    private readonly prestoService: PrestoAdapter,
    private readonly orderService: OrderService,
    private readonly queryRepo: OrderQueryRepo,
  ) {}

  @Get('order')
  async getHello(): Promise<any> {
    return this.orderService.getSalesPoint();
  }

  @ApiResponse({
    status: 200,
    description: 'Список блюд из Presto, для добавления в меню.',
    type: PrestoDishViewModel,
  })
  @UseGuards()
  @Get('order/menu')
  @UseGuards(ThrottlerGuard)
  async getMenu(): Promise<PrestoDishViewModel[]> {
    return this.orderService.getMenuService();
  }

  @ApiBearerAuth()
  @ApiResponse({
    status: 200,
    description: 'История заказов пользователя',
    type: OrderHistoryResponse,
  })
  @Get('order/my')
  @UseGuards(UserAuthGuard)
  async getMyOrders(
    @Param('userId') userId: string,
  ): Promise<OrderHistoryResponse> {
    const result: OrderEntity[] = await this.queryRepo.getOfUser(userId);
    return {
      orders: result.map((item: OrderEntity) => item.mapToHistoryViewModel()),
    };
  }

  @ApiQuery({
    name: 'addr',
    description: 'Адрес для проверки',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Проверка адреса. На факт не работает.',
  })
  @Get('order/address/:addr')
  @UseGuards(AdminAuthGuard)
  async specifyAddress(@Param('addr') addr: string): Promise<any> {
    return this.prestoService.specifyAddress(addr);
  }

  @Get('order/status')
  @UseGuards(UserAuthGuard)
  async getCurrentOrderStatus(
    @Param('userId') userId: string,
  ): Promise<OrderStatusResponseDto> {
    return this.orderService.getStatus(userId);
  }

  @Post('order')
  @UseGuards(UserAuthGuard)
  async makeOrder(
    @Param('userId') userId: string,
    @Body() orderInput: OrderInputModel,
  ): Promise<OrderViewModel> {
    return (
      await this.orderService.createOrder(orderInput, userId)
    ).mapToViewModel();
  }

  @Get('order/:id')
  @UseGuards(AdminAuthGuard)
  async getOrder(@Param('id') id: string): Promise<OrderViewModel> {
    const result: OrderEntity | null = await this.queryRepo.getOne(id);
    if (!result) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }
    return result.mapToViewModel();
  }

  @Post('orders/quote')
  @HttpCode(HttpStatus.OK)
  async quote(@Body() body: OrderRequestDto): Promise<OrderQuoteViewModel> {
    return this.orderService.quote(body);
  }

  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiBearerAuth()
  @UseGuards(OptionalUserAuthGuard)
  @Post('orders')
  async createOrderV2(
    @Req() request: Request & { params: { userId?: string } },
    @Body() body: CreateOrderRequestDto,
    @Headers('idempotency-key') idempotencyKey: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    if (!idempotencyKey || !/^[0-9a-fA-F-]{36}$/.test(idempotencyKey)) {
      throw new BadRequestException('Idempotency-Key header is required (UUID)');
    }
    const userId = request.params?.userId ?? null;
    const result = await this.orderService.createOrderV2(body, userId, idempotencyKey);
    response.status(result.created ? 201 : 200);
    return result.response;
  }

  @ApiBearerAuth()
  @ApiResponse({
    status: 200,
    description: 'Список заказов для админки',
    type: AdminOrderViewModel,
    isArray: true,
  })
  @UseGuards(AdminAuthGuard)
  @Get('admin/orders')
  async getAdminOrders(): Promise<AdminOrderViewModel[]> {
    return this.orderService.getAdminOrders();
  }

  @ApiBearerAuth()
  @ApiResponse({
    status: 200,
    description: 'Обновлённый заказ',
    type: AdminOrderViewModel,
  })
  @UseGuards(AdminAuthGuard)
  @Patch('admin/orders/:id/status')
  async updateOrderStatus(
    @Param('id') id: string,
    @Body() body: UpdateOrderStatusRequestDto,
  ): Promise<AdminOrderViewModel> {
    return this.orderService.updateOrderStatus(id, body);
  }

  @ApiBearerAuth()
  @ApiResponse({
    status: 200,
    description: 'Заказ отправлен в Presto',
    type: AdminOrderViewModel,
  })
  @UseGuards(AdminAuthGuard)
  @Post('admin/orders/:id/presto')
  async sendOrderToPresto(
    @Param('id') id: string,
  ): Promise<AdminOrderViewModel> {
    return this.orderService.sendOrderToPresto(id);
  }
}
