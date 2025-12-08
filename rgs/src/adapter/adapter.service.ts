import { Injectable } from '@nestjs/common';
import { BaseAdapter } from './base.adapter';
import { DemoOperatorAdapter } from './demo-operator.adapter';

@Injectable()
export class AdapterService {
  private adapters: Map<string, BaseAdapter> = new Map();

  constructor(private readonly demoAdapter: DemoOperatorAdapter) {
    this.adapters.set('demo', this.demoAdapter);
  }

  getAdapter(operatorCode: string): BaseAdapter {
    const adapter = this.adapters.get(operatorCode);
    if (!adapter) {
      return this.demoAdapter;
    }
    return adapter;
  }

  registerAdapter(operatorCode: string, adapter: BaseAdapter): void {
    this.adapters.set(operatorCode, adapter);
  }
}
