import { Module } from '@nestjs/common';
import { PrestoAdapter } from './presto.adapter';

@Module({
  controllers: [],
  imports: [],
  providers: [PrestoAdapter],
  exports: [PrestoAdapter],
})
export class PrestoModule {}
