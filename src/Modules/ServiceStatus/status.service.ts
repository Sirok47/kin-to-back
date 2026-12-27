import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { ServiceStatusEntity } from './status.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { ServiceStatusDTO } from './status.dto';

@Injectable()
export class StatusService {
  constructor(
    @InjectRepository(ServiceStatusEntity)
    private readonly repo: Repository<ServiceStatusEntity>,
  ) {}

  private readonly defaults = {
    isActive: false,
    approxReadyTime: 0,
    approxDeliveryTime: 0,
  };

  async getStatus(): Promise<ServiceStatusEntity> {
    const [status] = await this.repo.find({ order: { id: 'ASC' }, take: 1 });
    if (status) return status;
    return this.repo.save(this.repo.create(this.defaults));
  }

  async updateStatus(upd: ServiceStatusDTO): Promise<ServiceStatusEntity> {
    const current = await this.getStatus();
    if (upd.isActive !== undefined) current.isActive = upd.isActive;
    if (upd.approxReadyTime !== undefined)
      current.approxReadyTime = upd.approxReadyTime;
    if (upd.approxDeliveryTime !== undefined)
      current.approxDeliveryTime = upd.approxDeliveryTime;
    return this.repo.save(current);
  }
}
