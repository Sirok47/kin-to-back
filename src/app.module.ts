import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MenuModule } from './Modules/MenuCRUD/menu.module';
import { AuthModule } from './Modules/Auth/auth.module';
import { TypeormConfig } from '../typeorm.config';
import { ServiceStatusModule } from './Modules/ServiceStatus/status.module';
import { BannerModule } from './Modules/BannerCRUD/banner.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrestoModule } from './Modules/Adapters/SabyPresto/presto.module';
import { OrderModule } from './Modules/Order/order.module';

@Module({
  imports: [
    OrderModule,
    PrestoModule,
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 10000,
          limit: 3,
        },
      ],
    }),
    TypeOrmModule.forRoot({
      ...TypeormConfig,
      autoLoadEntities: true,
    }),
    AuthModule,
    MenuModule,
    ServiceStatusModule,
    BannerModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
