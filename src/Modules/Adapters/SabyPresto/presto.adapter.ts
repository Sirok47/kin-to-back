import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { CreatePrestoOrderDto } from './dto/create-order.dto';
import { config } from '../../../Settings/config';
import { OrderEntity } from '../../Order/entities/order.entity';
import { MenuResponseDto } from './dto/get-menu.dto';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateOrderResponseDto } from './dto/create-order-response.dto';
import { OrderStatusResponseDto } from './dto/get-order-response.dto';

@Injectable()
export class PrestoAdapter {
  private authUrl: string = 'https://online.saby.ru/oauth/service/';
  private authToken: string | null = null;
  private authTokenPromise: Promise<void> | null = null;
  constructor() {}

  private async getAuthToken(): Promise<void> {
    if (this.authTokenPromise) {
      return this.authTokenPromise;
    }

    this.authTokenPromise = (async () => {
      const response = await fetch(this.authUrl, {
        method: 'POST',
        body: JSON.stringify({
          app_client_id: config.SABY_CONNECTION_ID,
          app_secret: config.SABY_APP_SECRET,
          secret_key: config.SABY_SECRET_KEY,
        }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }
      this.authToken = (await response.json()).token;
    })();

    try {
      await this.authTokenPromise;
    } finally {
      this.authTokenPromise = null;
    }
  }

  private async handleAPIRequest(
    url: URL | string,
    options: RequestInit,
  ): Promise<any> {
    if (!this.authToken) {
      await this.getAuthToken();
      if (!this.authToken) throw new Error();
    }
    let i: number = 0;
    while (i <= 1) {
      const response: Response = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          'X-SBISAccessToken': this.authToken,
        },
      });
      if (response.status === 401 || response.status === 403) {
        await this.getAuthToken();
        i++;
        continue;
      }
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    }
  }

  async specifyAddress(address: string): Promise<any> {
    const url = new URL(
      'https://api.sbis.ru/retail/delivery/suggested-address?',
    );

    url.searchParams.set('address', address);
    //url.searchParams.set('pageSize', '50');

    return await this.handleAPIRequest(url, {
      method: 'GET',
    });
  }

  async getSalesPoint() {
    const url = new URL('https://api.sbis.ru/retail/point/list?');

    url.searchParams.set('product', 'delivery');

    return await this.handleAPIRequest(url, {
      method: 'GET',
    });
  }

  async getMenu(): Promise<MenuResponseDto> {
    const url = new URL('https://api.sbis.ru/retail/v2/nomenclature/list');

    url.searchParams.set('pointId', '172');
    url.searchParams.set('pageSize', '999');

    const response = (await this.handleAPIRequest(url, {
      method: 'GET',
    })) as unknown;

    const validationResult = await validate(
      plainToInstance(MenuResponseDto, response),
    );
    if (validationResult.length != 0) {
      throw new InternalServerErrorException(response);
    }

    return response as MenuResponseDto;
  }

  async createOrder(order: OrderEntity): Promise<string> {
    const url = new URL('https://api.sbis.ru/retail/order/create');

    const prestoOrder: CreatePrestoOrderDto =
      CreatePrestoOrderDto.assembleOrder(order);

    const response: CreateOrderResponseDto = (await this.handleAPIRequest(url, {
      method: 'POST',
      body: JSON.stringify(prestoOrder),
    })) as CreateOrderResponseDto;

    if (response.resultCode != 0 || !response.id) {
      throw new InternalServerErrorException();
    }

    return response.id;
  }

  async orderStatus(externalIds: string[]): Promise<OrderStatusResponseDto> {
    const url = new URL(`https://api.sbis.ru/retail/order/state`);

    externalIds.forEach((externalId) => {
      url.searchParams.set('externalIds', externalId);
    });

    return (await this.handleAPIRequest(url, {
      method: 'GET',
    })) as OrderStatusResponseDto;
  }
}
