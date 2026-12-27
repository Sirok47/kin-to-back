import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from '../users.entity';
import { ProfileViewModel } from './profiles.dto';
import { AddressEntity } from './address.entity';

@Entity({ name: 'Profiles' })
export class ProfileEntity {
  @PrimaryGeneratedColumn('rowid')
  id: string;
  //TODO: figure out what to store
  @Column('varchar', { nullable: true, length: 50 })
  name: string | null;

  @Column('varchar', { nullable: true, length: 50 })
  email: string | null;

  @Column('varchar', { nullable: true, length: 200 })
  address: string | null;

  @ManyToOne(() => AddressEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'defaultAddressId' })
  defaultAddress: AddressEntity | null;

  @Column('uuid', { nullable: true })
  defaultAddressId: string | null;

  @ManyToOne(() => AddressEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'lastUsedAddressId' })
  lastUsedAddress: AddressEntity | null;

  @Column('uuid', { nullable: true })
  lastUsedAddressId: string | null;

  @OneToOne(() => UserEntity, (user) => user.userProfile!, {
    onDelete: 'CASCADE',
    eager: true,
  })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;
  @Column()
  userId: string;

  addresses?: AddressEntity[];

  mapToViewModel(): ProfileViewModel {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      address: this.address,
      phone: this.user.phoneNumber,
      addresses: (this.addresses ?? []).map((a) => ({
        id: a.id,
        title: a.title,
        locality: a.locality,
        street: a.street,
        house: a.house,
        apartment: a.apartment ?? '',
        entrance: a.entrance ?? '',
        floor: a.floor ?? '',
        updatedAt:
          a.updatedAt instanceof Date
            ? a.updatedAt.toISOString()
            : new Date(a.updatedAt).toISOString(),
      })),
      defaultAddressId: this.defaultAddressId ?? null,
      lastUsedAddressId: this.lastUsedAddressId ?? null,
    };
  }
}
