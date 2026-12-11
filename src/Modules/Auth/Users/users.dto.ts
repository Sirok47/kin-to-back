import { IsPhoneNumber, IsUUID, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { normalizeRuPhone } from '../../../Utils/phone';

export class UserInputModel {
  @ApiProperty({
    example: '+74232497777',
    description: 'Телефонный номер пользователя',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeRuPhone(value) : value,
  )
  @IsPhoneNumber('RU', { message: 'Unsupported phone number' })
  phoneNumber: string;
}

export class ConfirmCodeInputModel extends UserInputModel {
  @ApiProperty({ type: String })
  @IsUUID('4')
  code: string;
}

export class AdminInputModel {
  @ApiProperty({
    example: 'qwerty',
    description: 'Логин админа',
  })
  @Length(5, 20)
  login: string;

  @ApiProperty({
    example: 'pass123',
    description: 'Пароль админа',
  })
  @Length(5, 50)
  password: string;
}
