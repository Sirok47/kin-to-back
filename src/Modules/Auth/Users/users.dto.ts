import { IsInt, IsPhoneNumber, Length, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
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
  @ApiProperty({
    type: Number,
    example: 1234,
    description: '4-значный SMS-код подтверждения',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  @Max(9999)
  code: number;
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
