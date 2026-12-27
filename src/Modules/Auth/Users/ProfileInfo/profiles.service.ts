import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { OrderEntity } from '../../../Order/entities/order.entity';
import { SessionEntity } from '../../session.entity';
import { UserEntity } from '../users.entity';
import { AddressEntity } from './address.entity';
import { AddressInputDto, ProfileInputModel } from './profiles.dto';
import { ProfileEntity } from './profiles.entity';

@Injectable()
export class UserInfoService {
  constructor(
    @InjectRepository(ProfileEntity)
    private readonly repo: Repository<ProfileEntity>,
    @InjectRepository(AddressEntity)
    private readonly addressRepo: Repository<AddressEntity>,
    @InjectRepository(UserEntity)
    private readonly usersRepo: Repository<UserEntity>,
    @InjectRepository(OrderEntity)
    private readonly ordersRepo: Repository<OrderEntity>,
    @InjectRepository(SessionEntity)
    private readonly sessionsRepo: Repository<SessionEntity>,
  ) {}

  async getInfoById(userId: string): Promise<ProfileEntity> {
    const profile = await this.repo.findOne({
      where: { userId },
      relations: { user: true },
    });
    if (!profile) {
      throw new NotFoundException('User not found');
    }
    profile.addresses = await this.getAddresses(userId);
    return profile;
  }

  async getAddresses(userId: string): Promise<AddressEntity[]> {
    return this.addressRepo.find({
      where: { userId },
      order: { updatedAt: 'DESC' },
    });
  }

  async updateProfile(
    userId: string,
    newProfile: ProfileInputModel,
  ): Promise<ProfileEntity> {
    const profile = await this.repo.findOne({
      where: { userId },
      relations: { user: true },
    });
    if (!profile) {
      throw new NotFoundException('User not found');
    }

    if (newProfile.name !== undefined) profile.name = newProfile.name;
    if (newProfile.email !== undefined) profile.email = newProfile.email;
    if (newProfile.address !== undefined) profile.address = newProfile.address;

    if (newProfile.addresses !== undefined) {
      await this.syncAddresses(userId, newProfile.addresses);
    }

    const addresses = await this.getAddresses(userId);
    const addressIds = new Set(addresses.map((a) => a.id));

    if (newProfile.defaultAddressId !== undefined) {
      if (
        newProfile.defaultAddressId !== null &&
        !addressIds.has(newProfile.defaultAddressId)
      ) {
        throw new BadRequestException('defaultAddressId does not belong to user');
      }
      profile.defaultAddressId = newProfile.defaultAddressId;
    }
    if (newProfile.lastUsedAddressId !== undefined) {
      if (
        newProfile.lastUsedAddressId !== null &&
        !addressIds.has(newProfile.lastUsedAddressId)
      ) {
        throw new BadRequestException('lastUsedAddressId does not belong to user');
      }
      profile.lastUsedAddressId = newProfile.lastUsedAddressId;
    }

    // keep legacy string address in sync when structured addresses exist
    if (newProfile.address === undefined && addresses.length > 0) {
      const primary =
        addresses.find((a) => a.id === profile.defaultAddressId) ?? addresses[0];
      profile.address = this.formatAddress(primary);
    }

    const saved = await this.repo.save(profile);
    saved.user = profile.user;
    saved.addresses = await this.getAddresses(userId);
    return saved;
  }

  async deleteAccount(userId: string): Promise<void> {
    const profile = await this.repo.findOne({
      where: { userId },
      relations: { user: true },
    });
    if (!profile) {
      throw new NotFoundException('User not found');
    }

    const orders = await this.ordersRepo.find({
      where: { userId },
      relations: { nomenclature: true },
    });
    for (const order of orders) {
      order.anonymize();
      order.anonymizeOnFinish = false;
    }
    if (orders.length > 0) {
      await this.ordersRepo.save(orders);
    }

    await this.sessionsRepo.delete({ userId });
    await this.addressRepo.delete({ userId });
    await this.repo.delete({ userId });
    await this.usersRepo.softDelete({ id: userId });
  }

  private async syncAddresses(
    userId: string,
    input: AddressInputDto[],
  ): Promise<void> {
    const existing = await this.getAddresses(userId);
    const existingById = new Map(existing.map((a) => [a.id, a]));
    const keepIds: string[] = [];

    for (const item of input) {
      if (item.id) {
        const current = existingById.get(item.id);
        if (!current) {
          throw new BadRequestException('Address does not belong to user');
        }
        current.title = item.title;
        current.locality = item.locality;
        current.street = item.street;
        current.house = item.house;
        current.apartment = item.apartment ?? '';
        current.entrance = item.entrance ?? '';
        current.floor = item.floor ?? '';
        await this.addressRepo.save(current);
        keepIds.push(current.id);
      } else {
        const created = this.addressRepo.create({
          userId,
          title: item.title,
          locality: item.locality,
          street: item.street,
          house: item.house,
          apartment: item.apartment ?? '',
          entrance: item.entrance ?? '',
          floor: item.floor ?? '',
        });
        const saved = await this.addressRepo.save(created);
        keepIds.push(saved.id);
      }
    }

    const toDelete = existing.filter((a) => !keepIds.includes(a.id)).map((a) => a.id);
    if (toDelete.length > 0) {
      // clear profile refs before delete to avoid FK issues
      const profile = await this.repo.findOneBy({ userId });
      if (profile) {
        let changed = false;
        if (profile.defaultAddressId && toDelete.includes(profile.defaultAddressId)) {
          profile.defaultAddressId = null;
          changed = true;
        }
        if (profile.lastUsedAddressId && toDelete.includes(profile.lastUsedAddressId)) {
          profile.lastUsedAddressId = null;
          changed = true;
        }
        if (changed) await this.repo.save(profile);
      }
      await this.addressRepo.delete({ id: In(toDelete), userId });
    }
  }

  private formatAddress(address: AddressEntity): string {
    return [address.locality, address.street, address.house, address.apartment]
      .filter((v) => !!v && v.trim().length > 0)
      .join(', ');
  }
}
