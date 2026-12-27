import { Module } from '@nestjs/common';
import { PrestoModule } from '../Adapters/SabyPresto/presto.module';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { MenuModule } from '../MenuCRUD/menu.module';
import { OrderRepository } from './order.repository';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrderEntity } from './entities/order.entity';
import { OrderQueryRepo } from './order.queryRepo';
import { OrderedDishEntity } from './entities/order.dish.entity';
import { OrderCounterEntity } from './entities/order-counter.entity';
import { OrderStatusHistoryEntity } from './entities/order-status-history.entity';
import { ServiceStatusModule } from '../ServiceStatus/status.module';
import { JwtService } from '@nestjs/jwt';
import { OptionalUserAuthGuard } from '../../Middlewares/Guards/optional-accessToken.guard';

@Module({
  controllers: [OrderController],
  imports: [
    PrestoModule,
    MenuModule,
    ServiceStatusModule,
    TypeOrmModule.forFeature([
      OrderEntity,
      OrderedDishEntity,
      OrderCounterEntity,
      OrderStatusHistoryEntity,
    ]),
  ],
  providers: [OrderService, OrderRepository, OrderQueryRepo, JwtService, OptionalUserAuthGuard],
  exports: [],
})
export class OrderModule {}
