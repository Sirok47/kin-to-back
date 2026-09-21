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
import { PaymentEntity } from './entities/order.payment.entity';

@Module({
  controllers: [OrderController],
  imports: [
    PrestoModule,
    MenuModule,
    TypeOrmModule.forFeature([OrderEntity, OrderedDishEntity, PaymentEntity]),
  ],
  providers: [OrderService, OrderRepository, OrderQueryRepo],
  exports: [],
})
export class OrderModule {}
