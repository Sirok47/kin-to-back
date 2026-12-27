import { ApiBearerAuth, ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { UserInfoService } from './profiles.service';
import {
  DeleteAccountResponse,
  ProfileInputModel,
  ProfileResponse,
} from './profiles.dto';
import { UserAuthGuard } from '../../../../Middlewares/Guards/accessToken.guard';

@ApiTags('User profile')
@UseGuards(UserAuthGuard)
@ApiBearerAuth()
@Controller()
export class ProfilesController {
  constructor(private readonly service: UserInfoService) {}

  @ApiResponse({
    status: 200,
    description: 'Returns current user profile.',
    type: ProfileResponse,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Get(['account/profile', 'user-info'])
  @HttpCode(HttpStatus.OK)
  async getInfo(@Param('userId') userId: string): Promise<ProfileResponse> {
    const profile = await this.service.getInfoById(userId);
    return { profile: profile.mapToViewModel() };
  }

  @ApiBody({ type: ProfileInputModel })
  @ApiResponse({
    status: 200,
    description: 'Returns updated user profile.',
    type: ProfileResponse,
  })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Put(['account/profile', 'user-info'])
  @HttpCode(HttpStatus.OK)
  async updateProfile(
    @Param('userId') userId: string,
    @Body() newProfile: ProfileInputModel,
  ): Promise<ProfileResponse> {
    const profile = await this.service.updateProfile(userId, newProfile);
    return { profile: profile.mapToViewModel() };
  }

  @ApiResponse({
    status: 200,
    description: 'Account deleted/anonymized.',
    type: DeleteAccountResponse,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @Delete('account/profile')
  @HttpCode(HttpStatus.OK)
  async deleteAccount(
    @Param('userId') userId: string,
  ): Promise<DeleteAccountResponse> {
    await this.service.deleteAccount(userId);
    return { deleted: true };
  }
}
