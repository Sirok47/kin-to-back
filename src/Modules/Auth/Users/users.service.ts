import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { UsersRepository } from './users.repository';
import { UserEntity } from './users.entity';
import { UserInputModel } from './users.dto';
import { HashService } from '../../Adapters/Crypto/bcrypt/bcrypt.adapter';
import { randomInt } from 'crypto';
import { CRYPTO_SYMBOL } from '../../Adapters/Crypto/crypto.interface';
import { config } from '../../../Settings/config';

@Injectable()
export class UsersService {
  constructor(
    private readonly repository: UsersRepository,
    @Inject(CRYPTO_SYMBOL)
    private readonly crypto: HashService,
  ) {}

  async createUser(user: UserInputModel): Promise<UserEntity> {
    if (await this.repository.findByPhoneNumber(user.phoneNumber)) {
      throw new ForbiddenException('Phone number already exists');
    }

    const newUser: UserEntity = UserEntity.createEntity(user);
    return await this.repository.save(newUser);
  }

  async deleteUser(id: string): Promise<boolean> {
    return this.repository.softDelete(id);
  }

  async genNewCode(user: UserEntity): Promise<number> {
    const now = new Date();
    if (!user.confirmationData.canResend(now, config.SMS_RESEND_COOLDOWN_SEC)) {
      throw new HttpException(
        'Too many requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = randomInt(1000, 10000);
    user.confirmationData.newCode(
      await this.crypto.toHash(code.toString()),
      config.SMS_CODE_TTL_MIN,
      now,
    );
    return code;
  }
}
