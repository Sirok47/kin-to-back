import { Injectable, InternalServerErrorException } from '@nestjs/common';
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

  async getStatus(): Promise<ServiceStatusEntity> {
    const res = await this.repo.find({
      order: { id: 'DESC' },
      take: 1,
      select: {
        approxReadyTime: true,
        approxDeliveryTime: true,
        isActive: true,
      },
    });
    if (!res.length) {
      throw new InternalServerErrorException('No repository found.');
    }
    return res[0];
  }

  async updateStatus(upd: ServiceStatusDTO): Promise<void> {
    const status = await this.repo.find({
      order: { id: 'DESC' },
      take: 1,
    });
    if (!status.length) {
      throw new InternalServerErrorException('No repository found.');
    }
    await this.repo.update({ id: status[0].id }, upd);
  }
}
