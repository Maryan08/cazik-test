import { Module } from '@nestjs/common';
import { AdapterService } from './adapter.service';
import { DemoOperatorAdapter } from './demo-operator.adapter';

@Module({
  providers: [AdapterService, DemoOperatorAdapter],
  exports: [AdapterService],
})
export class AdapterModule {}
