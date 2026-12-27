import { UserEntity } from './users.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('ConfirmationData')
export class ConfirmationDataEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('varchar', { length: 100, default: '' })
  confirmationCode: string = '';

  @Column('timestamp with time zone', { default: () => 'CURRENT_TIMESTAMP' })
  confirmationCodeExpDate: Date = new Date(0);

  @Column('boolean', { default: false })
  isConfirmed: boolean = false;

  @Column('int', { default: 0 })
  attempts: number = 0;

  @Column('timestamp with time zone', { nullable: true })
  lastSentAt: Date | null;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;

  @OneToOne(() => UserEntity, (user) => user.confirmationData, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column()
  userId: string;

  newCode(codeHash: string, ttlMin: number, now: Date = new Date()): void {
    this.confirmationCode = codeHash;
    this.confirmationCodeExpDate = new Date(now.getTime() + ttlMin * 60_000);
    this.attempts = 0;
    this.lastSentAt = now;
  }

  canResend(now: Date, cooldownSec: number): boolean {
    return (
      !this.lastSentAt ||
      now.getTime() - this.lastSentAt.getTime() >= cooldownSec * 1000
    );
  }

  isExpired(now: Date = new Date()): boolean {
    return (
      !this.confirmationCode ||
      this.confirmationCodeExpDate.getTime() < now.getTime()
    );
  }

  hasAttemptsLeft(maxAttempts: number): boolean {
    return this.attempts < maxAttempts;
  }

  registerFailedAttempt(): void {
    this.attempts += 1;
  }

  invalidateCode(): void {
    this.confirmationCode = '';
    this.confirmationCodeExpDate = new Date(0);
  }

  consumeCode(): void {
    this.confirmationCode = '';
    this.confirmationCodeExpDate = new Date(0);
    this.attempts = 0;
    this.isConfirmed = true;
  }
}
