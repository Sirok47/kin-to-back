import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'OrderCounters' })
export class OrderCounterEntity {
  @PrimaryColumn({ type: 'date' })
  businessDate: string;

  @Column('int', { default: 0 })
  lastNumber: number;
}
