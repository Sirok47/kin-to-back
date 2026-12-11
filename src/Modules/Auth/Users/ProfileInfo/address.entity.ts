import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from '../users.entity';

@Entity({ name: 'Addresses' })
export class AddressEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  userId: string;

  @ManyToOne(() => UserEntity, (user) => user.addresses, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column('text')
  title: string;

  @Column('text')
  locality: string;

  @Column('text')
  street: string;

  @Column('text')
  house: string;

  @Column('text', { default: '' })
  apartment: string;

  @Column('text', { default: '' })
  entrance: string;

  @Column('text', { default: '' })
  floor: string;

  @UpdateDateColumn()
  updatedAt: Date;
}
