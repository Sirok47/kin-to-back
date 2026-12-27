import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';
import { StatusService } from './status.service';
import { ServiceStatusDTO, ServiceStatusViewModel } from './status.dto';
import { AdminAuthGuard } from '../../Middlewares/Guards/admin.guard';

@ApiTags('Service availability')
@Controller('/status')
export class ServiceStatusController {
  constructor(private readonly service: StatusService) {}

  @ApiResponse({
    status: 200,
    description: 'Current service status',
    type: ServiceStatusViewModel,
  })
  @Get()
  async getStatus(): Promise<ServiceStatusViewModel> {
    return this.service.getStatus();
  }

  @ApiBody({ type: ServiceStatusDTO })
  @ApiResponse({
    status: 200,
    description: 'Updated status',
    type: ServiceStatusViewModel,
  })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiBearerAuth()
  @UseGuards(AdminAuthGuard)
  @Put()
  async setStatus(
    @Body() upd: ServiceStatusDTO,
  ): Promise<ServiceStatusViewModel> {
    const status = await this.service.updateStatus(upd);
    return status.mapToViewModel();
  }
}
